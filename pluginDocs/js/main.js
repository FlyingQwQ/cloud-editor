// Sidebar active link tracking
document.addEventListener('DOMContentLoaded', function() {
  const currentPath = window.location.pathname;
  const links = document.querySelectorAll('.sidebar a');
  links.forEach(link => {
    if (link.getAttribute('href') === currentPath ||
        currentPath.endsWith(link.getAttribute('href'))) {
      link.classList.add('active');
    }
  });
});