document.addEventListener('DOMContentLoaded', function () {
  const slider = document.getElementById('rewind');
  const display = document.getElementById('rewindValue');

  if (!slider || !display) return;
  display.textContent = Math.abs(slider.value);
  slider.addEventListener('input', function () {
    display.textContent = Math.abs(slider.value);
  });

  const enable = document.getElementById('enable');
  const enableValue = document.getElementById('enableValue');
  if (enable && enableValue) {
    enableValue.textContent = enable.checked ? 'Enabled' : 'Disabled';
    enable.addEventListener('change', function () {
      enableValue.textContent = enable.checked ? 'Enabled' : 'Disabled';
    });
  }

});
