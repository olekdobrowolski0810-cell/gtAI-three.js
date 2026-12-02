// 1. Scena, kamera i renderer
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb); // Niebo
scene.fog = new THREE.Fog(0x87ceeb, 20, 120);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

// 2. Światło
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
dirLight.position.set(30, 50, 30);
dirLight.castShadow = true;
scene.add(dirLight);

// 3. Podłoże i prosta droga
const groundGeo = new THREE.PlaneGeometry(300, 300);
const groundMat = new THREE.MeshLambertMaterial({ color: 0x3b7a57 });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const roadGeo = new THREE.PlaneGeometry(14, 300);
const roadMat = new THREE.MeshLambertMaterial({ color: 0x333333 });
const road = new THREE.Mesh(roadGeo, roadMat);
road.rotation.x = -Math.PI / 2;
road.position.y = 0.02;
scene.add(road);

// Kilka budynków w mieście
for (let i = -80; i <= 80; i += 40) {
    const bGeo = new THREE.BoxGeometry(12, Math.random() * 15 + 10, 12);
    const bMat = new THREE.MeshLambertMaterial({ color: 0x7f8c8d });
    const b1 = new THREE.Mesh(bGeo, bMat);
    b1.position.set(-18, bGeo.parameters.height / 2, i);
    scene.add(b1);

    const b2 = new THREE.Mesh(bGeo, bMat);
    b2.position.set(18, bGeo.parameters.height / 2, i + 15);
    scene.add(b2);
}

// 4. Postać gracza (Manekin 3D z animacją nóg)
const player = new THREE.Group();
const bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.2, 0.5), new THREE.MeshLambertMaterial({ color: 0x3498db }));
bodyMesh.position.y = 1.4;
const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshLambertMaterial({ color: 0xf1c40f }));
headMesh.position.y = 2.3;

const legGeo = new THREE.BoxGeometry(0.3, 0.8, 0.3);
const legMat = new THREE.MeshLambertMaterial({ color: 0x2c3e50 });
const leftLeg = new THREE.Mesh(legGeo, legMat);
leftLeg.position.set(-0.22, 0.4, 0);
const rightLeg = new THREE.Mesh(legGeo, legMat);
rightLeg.position.set(0.22, 0.4, 0);

player.add(bodyMesh, headMesh, leftLeg, rightLeg);
player.position.set(-3, 0, 5);
scene.add(player);

// 5. Samochód 3D
const car = new THREE.Group();
const carBody = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 4.6), new THREE.MeshLambertMaterial({ color: 0xe74c3c }));
carBody.position.y = 0.75;
const carCabin = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.7, 2.4), new THREE.MeshLambertMaterial({ color: 0x222222 }));
carCabin.position.set(0, 1.5, -0.3);
car.add(carBody, carCabin);

// Koła auta
const wheelGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.3, 16);
const wheelMat = new THREE.MeshLambertMaterial({ color: 0x111111 });
const wheelPositions = [[-1.25, 0.45, 1.4], [1.25, 0.45, 1.4], [-1.25, 0.45, -1.4], [1.25, 0.45, -1.4]];
wheelPositions.forEach(pos => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(...pos);
    car.add(w);
});

car.position.set(0, 0, 0);
scene.add(car);

// 6. Zmienne sterowania i stanu gry
const keys = {};
let inCar = false;
let carSpeed = 0;
let walkCycle = 0;
const statusText = document.getElementById('status');

window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    // Obsługa wsiadania i wysiadania klawiszem E
    if (e.code === 'KeyE') {
        if (!inCar) {
            const dist = player.position.distanceTo(car.position);
            if (dist < 4.5) {
                inCar = true;
                player.visible = false;
                statusText.innerHTML = 'Tryb: <strong>W samochodzie</strong> (Naciśnij <strong>E</strong>, aby wysiąść)';
            }
        } else {
            inCar = false;
            player.visible = true;
            // Ustaw gracza po lewej stronie auta
            const exitOffset = new THREE.Vector3(-2.2, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), car.rotation.y);
            player.position.copy(car.position).add(exitOffset);
            player.rotation.y = car.rotation.y;
            statusText.innerHTML = 'Tryb: <strong>Pieszo</strong> (Podejdź do auta i naciśnij <strong>E</strong>)';
        }
    }
});

window.addEventListener('keyup', (e) => { keys[e.code] = false; });

// Dopasowanie okna przy zmianie rozmiaru
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// 7. Główna pętla gry (60 FPS)
function animate() {
    requestAnimationFrame(animate);

    if (!inCar) {
        // Ruch postaci pieszo
        let moving = false;
        const speed = 0.15;
        if (keys['KeyW']) { player.position.z -= Math.cos(player.rotation.y) * speed; player.position.x -= Math.sin(player.rotation.y) * speed; moving = true; }
        if (keys['KeyS']) { player.position.z += Math.cos(player.rotation.y) * speed; player.position.x += Math.sin(player.rotation.y) * speed; moving = true; }
        if (keys['KeyA']) { player.rotation.y += 0.05; }
        if (keys['KeyD']) { player.rotation.y -= 0.05; }

        // Prosta animacja chodzenia nogami
        if (moving) {
            walkCycle += 0.2;
            leftLeg.rotation.x = Math.sin(walkCycle) * 0.6;
            rightLeg.rotation.x = -Math.sin(walkCycle) * 0.6;
        } else {
            leftLeg.rotation.x = 0;
            rightLeg.rotation.x = 0;
        }

        // Kamera za postacią
        const camOffset = new THREE.Vector3(0, 4, 8).applyAxisAngle(new THREE.Vector3(0, 1, 0), player.rotation.y);
        camera.position.lerp(player.position.clone().add(camOffset), 0.1);
        camera.lookAt(player.position.x, player.position.y + 1.5, player.position.z);

    } else {
        // Fizyka jazdy samochodem
        if (keys['KeyW']) carSpeed = Math.min(carSpeed + 0.02, 0.8);
        else if (keys['KeyS']) carSpeed = Math.max(carSpeed - 0.02, -0.4);
        else carSpeed *= 0.96; // Tarcie / zwalnianie

        if (Math.abs(carSpeed) > 0.01) {
            const turnDir = carSpeed > 0 ? 1 : -1;
            if (keys['KeyA']) car.rotation.y += 0.035 * turnDir;
            if (keys['KeyD']) car.rotation.y -= 0.035 * turnDir;
        }

        car.position.x -= Math.sin(car.rotation.y) * carSpeed;
        car.position.z -= Math.cos(car.rotation.y) * carSpeed;
        player.position.copy(car.position);

        // Kamera za samochodem
        const carCamOffset = new THREE.Vector3(0, 5, 11).applyAxisAngle(new THREE.Vector3(0, 1, 0), car.rotation.y);
        camera.position.lerp(car.position.clone().add(carCamOffset), 0.1);
        camera.lookAt(car.position.x, car.position.y + 1, car.position.z);
    }

    renderer.render(scene, camera);
}

animate();
