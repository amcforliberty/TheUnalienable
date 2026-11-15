(function () {
  // Inbox that receives signup notes. The first message asks this address to confirm.
  var NOTICE_MAILBOX = "";

  function setStatus(node, message, isError) {
    node.textContent = message;
    node.className = isError ? "notice-status is-error" : "notice-status";
  }

  function bind() {
    var form = document.getElementById("alliance-notices");
    var status = document.getElementById("alliance-notices-status");
    if (!form || !status) return;

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var data = new FormData(form);
      if (String(data.get("_honey") || "").trim()) return;

      var name = String(data.get("name") || "").trim();
      var email = String(data.get("email") || "").trim();
      var county = String(data.get("county") || "").trim();
      if (!name || !email) {
        setStatus(status, "Add a name and an email address.", true);
        return;
      }
      if (!NOTICE_MAILBOX) {
        setStatus(status, "The notice list is not receiving mail yet.", true);
        return;
      }

      var button = form.querySelector("button[type='submit']");
      if (button) button.disabled = true;
      setStatus(status, "Sending.", false);

      fetch("https://formsubmit.co/ajax/" + encodeURIComponent(NOTICE_MAILBOX), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({
          name: name,
          email: email,
          county: county,
          _subject: "Alliance notice list",
          _template: "table"
        })
      })
        .then(function (response) {
          if (!response.ok) throw new Error("not-sent");
          return response.json();
        })
        .then(function () {
          form.reset();
          setStatus(status, "Noted. Notices begin after the mail service confirms this list.", false);
        })
        .catch(function () {
          setStatus(status, "The note did not send. Try again in a moment.", true);
        })
        .finally(function () {
          if (button) button.disabled = false;
        });
    });
  }

  window.addEventListener("DOMContentLoaded", bind);
})();
