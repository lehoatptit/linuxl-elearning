import '@fontsource-variable/archivo/wdth.css';
import './styles/van-ban.css';
import { layToi } from './api.js';

// Hiện email liên hệ nếu server có đặt CONTACT_EMAIL.
layToi().then(
  ({ contact }) => {
    if (!contact) return;
    const o = document.getElementById('lien-he'),
      a = document.createElement('a');
    a.href = 'mailto:' + contact;
    a.textContent = contact;
    o.querySelector('p').append(' ', a);
    o.hidden = false;
  },
  () => {},
);
