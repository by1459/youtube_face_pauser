let missCount = 0;
const MISS_THRESHOLD = 2;
let botPause = false;
let userOverride = false;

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
    const { enableValue, rewindValue } = await getStorage(['enableValue','rewindValue']);
    if (!enableValue || userOverride) return;

    const detections = await faceapi.detectAllFaces(videoElement, new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.4 }));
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
    loadModels();
    const videoElement = await getVideoMedia();
    const videoInput = await getYouTubeVideo();
    console.log(videoElement);
    console.log(videoInput);
    ["pause", "play"].forEach(function(e) {
      videoInput.addEventListener(e, () => {
        if (!botPause) {
          if (e == 'pause') userOverride = true; else userOverride = false;
        }
      });
    });

    if (videoInput && videoElement) {
        setInterval(detectFaces, 500, videoElement, videoInput);
    }
}

main();
