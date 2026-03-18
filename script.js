const container = document.getElementById('canvas-container');

const scene = new THREE.Scene();

scene.fog = new THREE.FogExp2(0x000000, 0.001);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.z = 250;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
container.appendChild(renderer.domElement);

const radius = 145;
const widthSegments = 60;
const heightSegments = 60;
const geometry = new THREE.SphereGeometry(radius, widthSegments, heightSegments);
const edges = new THREE.WireframeGeometry(geometry);

const vertexShader = `
    varying vec3 vPosition;
    void main() {
        vPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

const fragmentShader = `
    varying vec3 vPosition;
    void main() {
        // Normalize coordinates relative to the sphere radius
        float nx = (vPosition.x / 145.0); // -1.0 to 1.0
        float ny = (vPosition.y / 145.0); // -1.0 to 1.0
        float nz = (vPosition.z / 145.0); // -1.0 to 1.0
        
        // Define colors matching the image (bright, glowing)
        vec3 colorYellow = vec3(1.0, 0.9, 0.1);
        vec3 colorOrange = vec3(1.0, 0.4, 0.0);
        vec3 colorRed = vec3(0.9, 0.05, 0.05);
        
        // Calculate a mixing parameter based on position
        // Top-left is yellow, bottom-right is red
        float mixVal = (nx - ny + 1.0) * 0.5; // Roughly 0.0 to 1.0 diagonally
        mixVal = clamp(mixVal, 0.0, 1.0);
        
        vec3 finalColor;
        if (mixVal < 0.5) {
            finalColor = mix(colorYellow, colorOrange, mixVal * 2.0);
        } else {
            finalColor = mix(colorOrange, colorRed, (mixVal - 0.5) * 2.0);
        }
        
        // Add a slight fading toward the back for 3D depth, but keep lines brighter than before
        float depthOpacity = (nz + 1.0) / 2.0; // 0.0 (back) to 1.0 (front)
        float opacity = mix(0.15, 0.9, depthOpacity);
        
        gl_FragColor = vec4(finalColor, opacity);
    }
`;

const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false, 
    blending: THREE.AdditiveBlending,
    wireframe: false
});

const globe = new THREE.LineSegments(edges, material);
globe.rotation.z = Math.PI / 8;
globe.rotation.x = Math.PI / 16;
scene.add(globe);

const particlesGeometry = new THREE.BufferGeometry();
const particlesCount = 300;
const posArray = new Float32Array(particlesCount * 3);
const colorsArray = new Float32Array(particlesCount * 3);

const colorY = new THREE.Color(0xffcc00);
const colorR = new THREE.Color(0xff3300);
const colorW = new THREE.Color(0xffffff);

for(let i = 0; i < particlesCount * 3; i++) {
    posArray[i] = (Math.random() - 0.5) * 800;
}

for(let i = 0; i < particlesCount; i++) {
    const rand = Math.random();
    let c = colorW;
    if(rand < 0.33) c = colorY;
    else if(rand < 0.66) c = colorR;
    
    colorsArray[i*3] = c.r;
    colorsArray[i*3+1] = c.g;
    colorsArray[i*3+2] = c.b;
}

particlesGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
particlesGeometry.setAttribute('color', new THREE.BufferAttribute(colorsArray, 3));

const particlesMaterial = new THREE.PointsMaterial({
    size: 2,
    vertexColors: true,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending
});

const particlesMesh = new THREE.Points(particlesGeometry, particlesMaterial);
scene.add(particlesMesh);

const gridMaterial = new THREE.LineBasicMaterial({
    color: 0xff0000,
    transparent: true,
    opacity: 0.1
});
const gridGeom = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-400, 0, -200),
    new THREE.Vector3(400, 0, -200),
    new THREE.Vector3(0, -400, -200),
    new THREE.Vector3(0, 400, -200)
]);
const grid = new THREE.LineSegments(gridGeom, gridMaterial);
scene.add(grid);


const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    
    const elapsedTime = clock.getElapsedTime();
    
    globe.rotation.y = elapsedTime * 0.05;
    
    particlesMesh.rotation.y = elapsedTime * 0.02;
    particlesMesh.rotation.x = elapsedTime * 0.01;
    
    renderer.render(scene, camera);
}

animate();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
