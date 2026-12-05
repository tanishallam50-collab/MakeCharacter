/* Short-lived visual effects: bullet tracers, impact sparks and muzzle flashes. */
const T = window.THREE;

export class Effects {
  constructor(scene) {
    this.scene = scene; this.tracers = []; this.sparks = [];
    this.sparkGeo = new T.SphereGeometry(0.06, 6, 4);
    this.flash = new T.PointLight(0xffd27a, 0, 8, 2); scene.add(this.flash); this.flashT = 0;
  }
  tracer(a, b, color = 0xfff2b0) {
    const l = new T.Line(new T.BufferGeometry().setFromPoints([a, b]), new T.LineBasicMaterial({ color, transparent: true, opacity: 0.9 }));
    this.scene.add(l); this.tracers.push({ l, t: 0.07 });
  }
  spark(p, color = 0xffd27a, n = 5) {
    for (let i = 0; i < n; i++) {
      const m = new T.Mesh(this.sparkGeo, new T.MeshBasicMaterial({ color, transparent: true }));
      m.position.copy(p); this.scene.add(m);
      this.sparks.push({ m, v: new T.Vector3(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5).multiplyScalar(5), t: 0.25 });
    }
  }
  muzzle(p) { this.flash.position.copy(p); this.flash.intensity = 3; this.flashT = 0.05; }
  update(dt) {
    for (let i = this.tracers.length - 1; i >= 0; i--) { const x = this.tracers[i]; x.t -= dt; x.l.material.opacity = Math.max(0, x.t / 0.07); if (x.t <= 0) { this.scene.remove(x.l); x.l.geometry.dispose(); x.l.material.dispose(); this.tracers.splice(i, 1); } }
    for (let i = this.sparks.length - 1; i >= 0; i--) { const s = this.sparks[i]; s.t -= dt; s.m.position.addScaledVector(s.v, dt); s.v.y -= 9 * dt; s.m.material.opacity = s.t / 0.25; if (s.t <= 0) { this.scene.remove(s.m); s.m.material.dispose(); this.sparks.splice(i, 1); } }
    if (this.flashT > 0) { this.flashT -= dt; if (this.flashT <= 0) this.flash.intensity = 0; }
  }
}
