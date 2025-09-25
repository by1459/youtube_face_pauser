// import * as faceapi from 'face-api.js';


async function getVideoMedia() {
    const videoElement = document.createElement('video');
    videoElement.id = "hiddenWebcam";
    videoElement.autoplay = "true";
    videoElement.muted = true; // Mute the video to ensure autoplay works without user interaction
    videoElement.playsinline = true;
    // videoElement.autoplay = true;

    try {
        const stream = await navigator.mediaDevices.getUserMedia({video: true});
        videoElement.srcObject = stream;
        document.body.appendChild(videoElement);

        await new Promise(resolve => {
            videoElement.onloadedmetadata = () => {
                videoElement.play();
                resolve();
            };
        });

        return videoElement;
    } catch (error) {
        console.log("Error accessing webcam");
        console.log(error);
    }
}

async function main() {
    const video = await getVideoMedia();
}

main();
