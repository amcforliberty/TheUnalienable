function openLinkedSigner() {
  const signer = document.getElementById(window.location.hash.slice(1));
  if (!(signer instanceof HTMLDetailsElement) || !signer.classList.contains('signer')) return;
  signer.open = true;
}
openLinkedSigner();
window.addEventListener('hashchange', openLinkedSigner);
