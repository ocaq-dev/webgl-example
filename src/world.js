import * as THREE from 'three';

export class WorldManager {
  constructor(scene) {
    this.scene = scene;

    this.obstacles = [];
    this.crystals = [];
    this.speed = 45; // forward units per second
    this.distanceTraveled = 0;

    this.spawnDistance = 160;
    this.despawnZ = 15;

    this.setupStarfield();
    this.setupTunnelRings();
    this.setupGroundGrid();
    this.initPools();
  }

  setupStarfield() {
    const starCount = 600;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 60;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 40;
      positions[i * 3 + 2] = -Math.random() * 200;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.18,
      transparent: true,
      opacity: 0.8,
    });

    this.starfield = new THREE.Points(geo, mat);
    this.scene.add(this.starfield);
  }

  setupTunnelRings() {
    this.rings = [];
    const ringGeo = new THREE.TorusGeometry(12, 0.08, 6, 24);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x1e293b,
      transparent: true,
      opacity: 0.35,
    });

    for (let i = 0; i < 12; i++) {
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.z = -i * 16;
      this.scene.add(ring);
      this.rings.push(ring);
    }
  }

  setupGroundGrid() {
    // Neon floor grid
    const size = 160;
    const divisions = 40;
    this.grid = new THREE.GridHelper(size, divisions, 0x0284c7, 0x0f172a);
    this.grid.position.y = -6.5;
    this.grid.position.z = -50;
    this.scene.add(this.grid);
  }

  initPools() {
    // Shared geometries & materials for peak WebGL performance
    this.obstacleGeos = [
      new THREE.CylinderGeometry(0.8, 0.8, 3.5, 6),
      new THREE.BoxGeometry(2.5, 2.5, 2.5),
      new THREE.TorusGeometry(1.8, 0.4, 8, 16),
    ];

    this.obstacleMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.6,
      roughness: 0.3,
      metalness: 0.7,
      flatShading: true,
    });

    this.crystalGeo = new THREE.OctahedronGeometry(0.85);
    this.crystalMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.9,
      roughness: 0.1,
      metalness: 0.9,
      flatShading: true,
    });

    // Populate initial obstacles ahead
    for (let i = 0; i < 18; i++) {
      this.spawnObstacle(-40 - i * 12);
    }

    // Populate initial crystals
    for (let i = 0; i < 14; i++) {
      this.spawnCrystal(-30 - i * 14);
    }
  }

  spawnObstacle(zPos) {
    const geo = this.obstacleGeos[Math.floor(Math.random() * this.obstacleGeos.length)];
    const mesh = new THREE.Mesh(geo, this.obstacleMat);

    mesh.position.set(
      (Math.random() - 0.5) * 16,
      (Math.random() - 0.5) * 8,
      zPos
    );

    mesh.rotation.set(
      Math.random() * Math.PI,
      Math.random() * Math.PI,
      Math.random() * Math.PI
    );

    mesh.userData = {
      rotSpeedX: (Math.random() - 0.5) * 2,
      rotSpeedY: (Math.random() - 0.5) * 2,
      radius: 1.2,
      active: true,
    };

    this.scene.add(mesh);
    this.obstacles.push(mesh);
  }

  spawnCrystal(zPos) {
    const mesh = new THREE.Mesh(this.crystalGeo, this.crystalMat);
    mesh.position.set(
      (Math.random() - 0.5) * 15,
      (Math.random() - 0.5) * 7,
      zPos
    );

    mesh.userData = {
      radius: 1.0,
      active: true,
    };

    this.scene.add(mesh);
    this.crystals.push(mesh);
  }

  update(delta, currentSpeed) {
    const moveZ = currentSpeed * delta;
    this.distanceTraveled += moveZ;

    // 1. Move starfield
    const starArr = this.starfield.geometry.attributes.position.array;
    for (let i = 2; i < starArr.length; i += 3) {
      starArr[i] += moveZ * 1.5;
      if (starArr[i] > 10) {
        starArr[i] = -200;
        starArr[i - 2] = (Math.random() - 0.5) * 60;
        starArr[i - 1] = (Math.random() - 0.5) * 40;
      }
    }
    this.starfield.geometry.attributes.position.needsUpdate = true;

    // 2. Move tunnel rings
    for (const ring of this.rings) {
      ring.position.z += moveZ;
      if (ring.position.z > this.despawnZ) {
        ring.position.z -= 12 * 16;
      }
    }

    // 3. Move floor grid
    this.grid.position.z = -50 + (this.distanceTraveled % 4);

    // 4. Move and rotate obstacles
    for (const obs of this.obstacles) {
      obs.position.z += moveZ;
      obs.rotation.x += obs.userData.rotSpeedX * delta;
      obs.rotation.y += obs.userData.rotSpeedY * delta;

      if (obs.position.z > this.despawnZ) {
        // Recycle to the front
        obs.position.set(
          (Math.random() - 0.5) * 16,
          (Math.random() - 0.5) * 8,
          -this.spawnDistance - Math.random() * 20
        );
        obs.userData.active = true;
      }
    }

    // 5. Move and rotate crystals
    for (const c of this.crystals) {
      c.position.z += moveZ;
      c.rotation.y += 3.0 * delta;
      c.rotation.z += 1.5 * delta;

      if (c.position.z > this.despawnZ) {
        c.position.set(
          (Math.random() - 0.5) * 15,
          (Math.random() - 0.5) * 7,
          -this.spawnDistance - Math.random() * 20
        );
        c.userData.active = true;
        c.visible = true;
      }
    }
  }

  checkCollisions(playerShip, onHitObstacle, onCollectCrystal) {
    const shipPos = playerShip.mesh.position;
    const shipRadius = playerShip.collisionRadius;

    // Check Obstacles
    for (const obs of this.obstacles) {
      if (!obs.userData.active) continue;
      // Fast Z-axis check before full distance
      if (Math.abs(obs.position.z - shipPos.z) < 1.8) {
        const dist = shipPos.distanceTo(obs.position);
        if (dist < shipRadius + obs.userData.radius) {
          obs.userData.active = false;
          onHitObstacle(obs);
        }
      }
    }

    // Check Crystals
    for (const c of this.crystals) {
      if (!c.userData.active || !c.visible) continue;
      if (Math.abs(c.position.z - shipPos.z) < 1.8) {
        const dist = shipPos.distanceTo(c.position);
        if (dist < shipRadius + c.userData.radius) {
          c.userData.active = false;
          c.visible = false;
          onCollectCrystal(c);
        }
      }
    }
  }

  reset() {
    this.distanceTraveled = 0;
    this.obstacles.forEach((obs, idx) => {
      obs.position.set(
        (Math.random() - 0.5) * 16,
        (Math.random() - 0.5) * 8,
        -40 - idx * 12
      );
      obs.userData.active = true;
    });

    this.crystals.forEach((c, idx) => {
      c.position.set(
        (Math.random() - 0.5) * 15,
        (Math.random() - 0.5) * 7,
        -30 - idx * 14
      );
      c.userData.active = true;
      c.visible = true;
    });
  }
}

