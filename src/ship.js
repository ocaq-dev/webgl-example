import * as THREE from 'three';

export class PlayerShip {
  constructor(scene) {
    this.scene = scene;
    this.mesh = new THREE.Group();

    this.position = new THREE.Vector3(0, 0, 0);
    this.targetPosition = new THREE.Vector3(0, 0, 0);

    this.speed = 18;
    this.roll = 0;
    this.pitch = 0;

    // Movement boundaries
    this.xLimit = 8.5;
    this.yLimit = 4.5;

    // Shield & health
    this.maxShield = 100;
    this.shield = 100;
    this.isInvulnerable = false;
    this.invulnerableTimer = 0;

    this.collisionRadius = 0.9;

    this.buildMesh();
    this.buildThrusters();

    this.scene.add(this.mesh);
  }

  buildMesh() {
    // 1. Fuselage
    const bodyGeo = new THREE.ConeGeometry(0.7, 3.2, 5);
    bodyGeo.rotateX(Math.PI / 2);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.85,
      roughness: 0.25,
      flatShading: true,
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    this.mesh.add(body);

    // 2. Cockpit Canopy (Glowing Cyan Visor)
    const canopyGeo = new THREE.ConeGeometry(0.35, 1.4, 4);
    canopyGeo.rotateX(Math.PI / 2);
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0x00f0ff,
      emissive: 0x00d2ff,
      emissiveIntensity: 0.7,
      metalness: 0.2,
      roughness: 0.1,
    });
    const canopy = new THREE.Mesh(canopyGeo, canopyMat);
    canopy.position.set(0, 0.28, 0.2);
    this.mesh.add(canopy);

    // 3. Swept Delta Wings
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0.5);
    wingShape.lineTo(2.4, -0.9);
    wingShape.lineTo(2.2, -1.2);
    wingShape.lineTo(0, -0.6);
    wingShape.lineTo(-2.2, -1.2);
    wingShape.lineTo(-2.4, -0.9);
    wingShape.closePath();

    const wingExtrude = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.04,
      bevelThickness: 0.04,
    });
    wingExtrude.rotateX(Math.PI / 2);

    const wingMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.8,
      roughness: 0.3,
      flatShading: true,
    });
    const wings = new THREE.Mesh(wingExtrude, wingMat);
    wings.position.set(0, 0, 0);
    this.mesh.add(wings);

    // 4. Wingtip Neon Lasers/Fins
    const finGeo = new THREE.BoxGeometry(0.08, 0.5, 0.8);
    const neonFinMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.9,
    });

    const leftFin = new THREE.Mesh(finGeo, neonFinMat);
    leftFin.position.set(-2.2, 0.15, -0.9);
    this.mesh.add(leftFin);

    const rightFin = new THREE.Mesh(finGeo, neonFinMat);
    rightFin.position.set(2.2, 0.15, -0.9);
    this.mesh.add(rightFin);

    // 5. Dual Engine Exhaust Rings
    const ringGeo = new THREE.TorusGeometry(0.22, 0.06, 8, 16);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    const leftRing = new THREE.Mesh(ringGeo, ringMat);
    leftRing.position.set(-0.38, 0, -1.4);
    this.mesh.add(leftRing);

    const rightRing = new THREE.Mesh(ringGeo, ringMat);
    rightRing.position.set(0.38, 0, -1.4);
    this.mesh.add(rightRing);

    // Point Light attached to thrusters
    this.engineLight = new THREE.PointLight(0x00f0ff, 2.5, 8);
    this.engineLight.position.set(0, 0, -1.8);
    this.mesh.add(this.engineLight);
  }

  buildThrusters() {
    const particleCount = 45;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const velocities = [];

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 0.4;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 0.2;
      positions[i * 3 + 2] = -1.6 - Math.random() * 2.5;

      velocities.push({
        z: -(Math.random() * 0.3 + 0.2),
        spreadX: (Math.random() - 0.5) * 0.02,
        spreadY: (Math.random() - 0.5) * 0.02,
        life: Math.random(),
      });
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.16,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });

    this.particles = new THREE.Points(geo, mat);
    this.particleVelocities = velocities;
    this.mesh.add(this.particles);
  }

  update(delta, input, isBoosting) {
    // 1. Target positioning from input (-1 to 1)
    const moveSpeed = isBoosting ? 26 : 18;
    this.targetPosition.x += input.x * moveSpeed * delta;
    this.targetPosition.y += input.y * moveSpeed * delta;

    // Clamp boundaries
    this.targetPosition.x = Math.max(-this.xLimit, Math.min(this.xLimit, this.targetPosition.x));
    this.targetPosition.y = Math.max(-this.yLimit, Math.min(this.yLimit, this.targetPosition.y));

    // Smooth position lerp
    this.mesh.position.x += (this.targetPosition.x - this.mesh.position.x) * (delta * 14);
    this.mesh.position.y += (this.targetPosition.y - this.mesh.position.y) * (delta * 14);

    // Banking animation (Roll left/right based on horizontal velocity)
    const targetRoll = -input.x * 0.65;
    const targetPitch = input.y * 0.3;

    this.mesh.rotation.z += (targetRoll - this.mesh.rotation.z) * (delta * 10);
    this.mesh.rotation.x += (targetPitch - this.mesh.rotation.x) * (delta * 10);

    // Update thruster exhaust particles
    this.updateParticles(delta, isBoosting);

    // Handle invulnerability blinking
    if (this.isInvulnerable) {
      this.invulnerableTimer -= delta;
      const blink = Math.floor(this.invulnerableTimer * 12) % 2 === 0;
      this.mesh.visible = blink;
      if (this.invulnerableTimer <= 0) {
        this.isInvulnerable = false;
        this.mesh.visible = true;
      }
    }
  }

  updateParticles(delta, isBoosting) {
    const posAttr = this.particles.geometry.attributes.position;
    const arr = posAttr.array;

    for (let i = 0; i < this.particleVelocities.length; i++) {
      const v = this.particleVelocities[i];
      arr[i * 3 + 2] += (v.z * (isBoosting ? 2.2 : 1.0));
      arr[i * 3] += v.spreadX;
      arr[i * 3 + 1] += v.spreadY;

      if (arr[i * 3 + 2] < -4.5) {
        const side = Math.random() > 0.5 ? 0.38 : -0.38;
        arr[i * 3] = side + (Math.random() - 0.5) * 0.15;
        arr[i * 3 + 1] = (Math.random() - 0.5) * 0.15;
        arr[i * 3 + 2] = -1.5;
      }
    }
    posAttr.needsUpdate = true;

    // Thruster color shift when boosting
    this.engineLight.intensity = isBoosting ? 5.0 : 2.5;
    this.engineLight.color.setHex(isBoosting ? 0xec4899 : 0x00f0ff);
  }

  takeDamage(amount = 34) {
    if (this.isInvulnerable) return false;
    this.shield = Math.max(0, this.shield - amount);
    this.isInvulnerable = true;
    this.invulnerableTimer = 1.2;
    return true;
  }

  heal(amount = 20) {
    this.shield = Math.min(this.maxShield, this.shield + amount);
  }

  reset() {
    this.mesh.position.set(0, 0, 0);
    this.targetPosition.set(0, 0, 0);
    this.mesh.rotation.set(0, 0, 0);
    this.shield = 100;
    this.isInvulnerable = false;
    this.invulnerableTimer = 0;
    this.mesh.visible = true;
  }
}

