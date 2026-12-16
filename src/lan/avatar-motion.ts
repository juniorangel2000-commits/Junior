import type {LanPose} from './contract';

export const POSE_INTERVAL_MS = 1000 / 30;
const SNAP_DISTANCE = 64;

export class AvatarMotion {
  private from: {x:number;y:number};
  private target: LanPose;
  private start: number;
  private duration = POSE_INTERVAL_MS;

  constructor(pose: LanPose, now: number) {
    this.from = pose;
    this.target = pose;
    this.start = now;
  }

  receive(pose: LanPose, now: number): void {
    if (pose.x === this.target.x && pose.y === this.target.y) return;
    const current = this.position(now);
    const jumped = Math.hypot(pose.x-current.x, pose.y-current.y) >= SNAP_DISTANCE;
    this.from = jumped ? pose : current;
    this.duration = Math.max(POSE_INTERVAL_MS, Math.min(100, now-this.start));
    this.target = pose;
    this.start = now;
  }

  position(now: number): {x:number;y:number} {
    const progress = Math.max(0, Math.min(1, (now-this.start)/this.duration));
    return {
      x: this.from.x+(this.target.x-this.from.x)*progress,
      y: this.from.y+(this.target.y-this.from.y)*progress,
    };
  }
}
