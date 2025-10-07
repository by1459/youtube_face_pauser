const slider = document.getElementById('rewind');
const display = document.getElementById('rewindValue');

const enable = document.getElementById('enable');
const enableValue = document.getElementById('enableValue');

document.addEventListener('DOMContentLoaded', function () {

  chrome.storage.sync.get(['rewindValue'], (result) => {
    if (result.rewindValue) {
      slider.value = result.rewindValue;
      display.textContent = Math.abs(slider.value);
    }
  });

  chrome.storage.sync.get(['enableValue'], (result) => {
    if (result.enableValue) {
      enableValue.textContent = result.enableValue ? 'Enabled' : 'Disabled';
      enable.checked = result.enableValue;
    }
  });
});

slider.addEventListener('input', function () {
  display.textContent = Math.abs(slider.value);
  chrome.storage.sync.set({rewindValue: slider.value});
});

enable.addEventListener('change', function () {
  enableValue.textContent = enable.checked ? 'Enabled' : 'Disabled';
  chrome.storage.sync.set({enableValue: enable.checked});
});