const fallback = () => {
  const stage = document.getElementById('stage');
  stage.classList.remove('interactive');
  document.getElementById('loading').hidden = true;
  const message = document.getElementById('error');
  message.textContent = '当前显示静态全图';
  message.hidden = false;
  const tools = document.querySelector('.pan-tools');
  if (tools) tools.hidden = true;
};
window.addEventListener('art-unavailable', fallback);
document.getElementById('loading').hidden = false;
import('./viewer.js').catch(fallback);
