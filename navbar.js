document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('navbar-container');

  const checkForButton = () => {
    const btn = document.getElementById('mobile-menu-btn');
    if (btn) {
      initMobileMenu();
      return true;
    }
    return false;
  };

  if (checkForButton()) return;

  if (!container) return;

  const observer = new MutationObserver(() => {
    if (checkForButton()) {
      observer.disconnect();
    }
  });

  observer.observe(container, { childList: true, subtree: true });
});

function initMobileMenu() {
  requestAnimationFrame(() => {
    const btn = document.getElementById('mobile-menu-btn');
    const menu = document.getElementById('mobile-menu');

    if (!btn || !menu || btn.hasAttribute('data-init')) return;

    btn.setAttribute('data-init', 'true');

    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);
    newBtn.setAttribute('data-init', 'true');

    const spans = newBtn.querySelectorAll('div > div');
    const links = menu.querySelectorAll('.mobile-link, .contact-info');
    const mainNav = newBtn.closest('nav') || document.getElementById('main-nav');
    const menuBg = document.getElementById('menu-bg');
    let isOpen = false;

    const linkContainer = menu.querySelector('.menu-links') || menu.querySelector('.relative.z-10');
    if (linkContainer) linkContainer.classList.add('group');

    function setMenuState(open) {
      isOpen = open;
      newBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      newBtn.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
      menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    }

    links.forEach(link => {
      if (link.classList.contains('mobile-link') && !link.hasAttribute('data-text-rolled')) {
        link.setAttribute('data-text-rolled', 'true');
        const text = (link.getAttribute('aria-label') || link.textContent).trim();
        link.setAttribute('aria-label', text);
        link.textContent = '';

        const sr = document.createElement('span');
        sr.className = 'sr-only';
        sr.textContent = text;

        const visual = document.createElement('span');
        visual.className = 'roll-text';
        visual.setAttribute('aria-hidden', 'true');

        const letters = [...text];
        letters.forEach((char, index) => {
          const wrapper = document.createElement('span');
          wrapper.className = 'roll-letter';
          wrapper.setAttribute('aria-hidden', 'true');

          const inner = document.createElement('span');
          inner.className = 'roll-inner';
          inner.style.transitionDelay = `${index * 70}ms`;

          const topVal = document.createElement('span');
          topVal.textContent = char === ' ' ? '\u00A0' : char;
          topVal.className = 'block';
          topVal.setAttribute('aria-hidden', 'true');

          const bottomVal = document.createElement('span');
          bottomVal.textContent = char === ' ' ? '\u00A0' : char;
          bottomVal.className = 'block roll-letter-accent';
          bottomVal.setAttribute('aria-hidden', 'true');

          inner.appendChild(topVal);
          inner.appendChild(bottomVal);
          wrapper.appendChild(inner);
          visual.appendChild(wrapper);
        });

        link.appendChild(sr);
        link.appendChild(visual);
      }

      if (link.dataset && link.dataset.bg) {
        const img = new Image();
        img.src = link.dataset.bg;

        link.addEventListener('mouseenter', () => {
          if (menuBg) {
            menuBg.style.backgroundImage = `url('${link.dataset.bg}')`;
            menuBg.classList.remove('opacity-0');
            menuBg.classList.add('opacity-50');
          }
        });

        link.addEventListener('mouseleave', () => {
          if (menuBg) {
            menuBg.classList.remove('opacity-50');
            menuBg.classList.add('opacity-0');
          }
        });
      }

      link.addEventListener('click', () => {
        const href = link.getAttribute('href');
        if (!href || href.startsWith('#') || href.startsWith('tel:') || href.startsWith('mailto:')) {
          if (isOpen) newBtn.click();
        }
      });
    });

    newBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const nextOpen = !isOpen;
      setMenuState(nextOpen);
      if (nextOpen) {
        menu.classList.remove('translate-x-full');
        document.body.style.overflow = 'hidden';

        if (mainNav) {
          mainNav.classList.remove('z-[900]');
          mainNav.classList.add('z-[10000]');
        }

        spans[0].style.transform = 'rotate(-45deg) translate(-5px, 6px)';
        spans[1].style.opacity = '0';
        spans[2].style.transform = 'rotate(45deg) translate(-5px, -6px)';

        setTimeout(() => {
          links.forEach(link => {
            link.classList.remove('opacity-0', 'translate-y-8');
          });
        }, 300);
      } else {
        menu.classList.add('translate-x-full');
        document.body.style.overflow = '';

        if (mainNav) {
          setTimeout(() => {
            mainNav.classList.remove('z-[10000]');
            mainNav.classList.add('z-[900]');
          }, 500);
        }

        spans[0].style.transform = 'none';
        spans[1].style.opacity = '1';
        spans[2].style.transform = 'none';

        links.forEach(link => {
          link.classList.add('opacity-0', 'translate-y-8');
        });
      }
    });

    menu.addEventListener('click', (e) => {
      if (isOpen && (e.target === menu || e.target.id === 'menu-overlay' || e.target.id === 'mobile-menu')) {
        newBtn.click();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen) {
        newBtn.click();
      }
    });
  });
}
