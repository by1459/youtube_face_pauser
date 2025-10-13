let missCount = 0;
const MISS_THRESHOLD = 2;
let botPause = false;
let userOverride = false;
let _intervalId = null;
let _videoElement = null; 
let _videoInput = null;

async function loadModels() {
  const MODEL_URL = chrome.runtime.getURL('models');
  try {
    await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
    console.log("Models loaded successfully.");
  } catch (error) {
    console.error("Error loading models:", error);` `
  }
}

async function getVideoMedia() {
    const videoElement = document.createElement('video');
    videoElement.id = "hiddenWebcam";
    videoElement.autoplay = "true";
    videoElement.muted = "true";

    try {
        const stream = await navigator.mediaDevices.getUserMedia({video: true});
        videoElement.srcObject = stream;
        document.body.appendChild(videoElement); 
        return videoElement;
    } catch (error) {
        console.log("Error accessing webcam");
        console.log(error);
    }
}

function getStorage(keys) {
  return new Promise((resolve, reject) => {
    chrome.storage.sync.get(keys, (items) => {
      if (chrome.runtime.lastError) return reject(chrome.runtime.lastError);
      resolve(items);
    });
  });
}

async function detectFaces(videoElement, videoInput) {
  try {
    const { rewindValue } = await getStorage(['rewindValue']);
    const detections = await faceapi.detectAllFaces(videoElement, new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.4 }));
    if (userOverride) return;
    if (detections && detections.length > 0) {
      missCount = 0;
      if (videoInput.paused) {
        botPause = true;
        await Promise.all([
          videoInput.play(),
          onceEvent(videoInput, 'play')
        ]);
        botPause = false;
      }
    } else {
      missCount++;
      if (missCount >= MISS_THRESHOLD) {
        if (!videoInput.paused) {
          videoInput.currentTime = videoInput.currentTime + Number(rewindValue || 0);
        }
        botPause = true;
        await Promise.all([
          videoInput.pause(),
          onceEvent(videoInput, 'pause')
        ]);
        botPause = false;
      }
    }
  } catch (err) { console.error(err); }
}

function getYouTubeVideo() {
    return new Promise((resolve) => {
        const checkForVideo = () => {
            const video = document.querySelector('video.html5-main-video');
            if (video) {
                resolve(video);
            } else {
                setTimeout(checkForVideo, 100);
            }
        };
        checkForVideo();
    });
}

function onceEvent(target, eventName) {
  return new Promise(resolve => {
    const handler = (ev) => {
      resolve(ev);
      target.removeEventListener(eventName, handler);
    };
    target.addEventListener(eventName, handler);
  });
}

async function main() {
    // Check whether the feature is enabled in storage before starting
    try {
      const { enableValue } = await getStorage(['enableValue']);
      if (!enableValue) return; // feature disabled, do nothing
    } catch (e) {
      // if storage read fails, proceed conservatively and don't start
      console.error('Failed to read enableValue from storage', e);
      return;
    }
    _videoElement = await getVideoMedia();
    _videoInput = await getYouTubeVideo();
    console.log(_videoElement);
    console.log(_videoInput);

    if (_videoInput) {
      ["pause", "play"].forEach(function(e) {
        _videoInput.addEventListener(e, () => {
          if (!botPause) {
            if (e == 'pause') userOverride = true; else userOverride = false;
          }
        });
      });
    }

    if (_videoInput && _videoElement) {
      if (_intervalId) clearInterval(_intervalId);
      _intervalId = setInterval(detectFaces, 500, _videoElement, _videoInput);
    }
}

function stop() {
  if (_intervalId) {
    clearInterval(_intervalId);
    _intervalId = null;
  }
  // remove hidden webcam element
  if (_videoElement && _videoElement.parentNode) {
    try { _videoElement.srcObject && _videoElement.srcObject.getTracks().forEach(t => t.stop()); } catch(e){}
    _videoElement.parentNode.removeChild(_videoElement);
    _videoElement = null;
  }
  _videoInput = null;
}

// Helper to check if current location is a video watch page
function isWatchPage(url) {
  try {
    const u = new URL(url, location.origin);
    return u.pathname === '/watch' && u.searchParams.has('v');
  } catch (e) { return false; }
}

// React to SPA navigation on YouTube (history pushState/replaceState and popstate)
function setupNavigationListener() {
  const _wrap = (type) => {
    const original = history[type];
    return function() {
      const rv = original.apply(this, arguments);
      window.dispatchEvent(new Event('yt-navigate'));
      return rv;
    };
  };
  history.pushState = _wrap('pushState');

  // react when navigation happens
  window.addEventListener('yt-navigate', async () => {
    // small delay to let YouTube update DOM
    setTimeout(async () => {
      if (isWatchPage(location.href)) {
        // start or re-start
        if (!_intervalId) await main();
      } else {
        // left watch page
        stop();
      }
    }, 500);
  });
}

// Load models once
// Initialize: listen for SPA navigation and storage changes
setupNavigationListener();

// Helper to start or stop based on enableValue
async function initFromStorage() {
  try {
    const { enableValue } = await getStorage(['enableValue']);
    if (enableValue) {
      // load models and start if on a watch page
      loadModels();
      if (isWatchPage(location.href)) await main();
    } else {
      // ensure everything is stopped
      stop();
    }
  } catch (e) {
    console.error('initFromStorage error', e);
  }

  // watch for runtime changes to enableValue
  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'sync') return;
      if (!changes.hasOwnProperty('enableValue')) return;
      const newVal = changes.enableValue.newValue;
      if (newVal) {
        // enabled -> load models and start if on video page
        loadModels();
        if (isWatchPage(location.href)) main();
      } else {
        // disabled -> stop everything
        stop();
      }
    });
  } catch (e) {
    console.error('Failed to attach storage.onChanged listener', e);
  }
}

initFromStorage();
