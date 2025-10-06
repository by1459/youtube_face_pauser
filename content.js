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

async function detectFaces(videoElement, videoInput) {
    const faceDetection = await faceapi.detectAllFaces(videoElement, new faceapi.TinyFaceDetectorOptions());
    console.log(faceDetection);
    if (faceDetection.length > 0) {
        videoInput.play();
    }
    else {
        videoInput.pause();
    }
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

async function main() {
    loadModels();
    const videoElement = await getVideoMedia();
    const videoInput = await getYouTubeVideo();
    console.log(videoElement);
    console.log(videoInput);
    if (videoInput && videoElement) {
        setInterval(detectFaces, 1000, videoElement, videoInput);
    }
}

main();
