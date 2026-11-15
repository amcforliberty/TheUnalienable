const records = document.querySelector('.record-disclosure');
const mobileMenu = document.querySelector('.mobile-editorial-nav');

function revealLinkedRecord() {
  const id = window.location.hash.slice(1);
  const target = id && document.getElementById(id);
  if (!target || !records.contains(target) || records.open) return;

  records.open = true;
  target.scrollIntoView();
}

if (!window.location.hash) records.open = false;
window.addEventListener('hashchange', revealLinkedRecord);

mobileMenu.addEventListener('click', (event) => {
  if (event.target.closest('a')) mobileMenu.open = false;
});

mobileMenu.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !mobileMenu.open) return;

  mobileMenu.open = false;
  mobileMenu.querySelector('summary').focus();
});
