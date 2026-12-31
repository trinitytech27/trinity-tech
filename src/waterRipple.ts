/** Press feedback now belongs to each control, never a detached viewport overlay.
 * Navigation keeps its own existing liquid spring and icon animation.
 */
import "./water-ripple.css";

export function installWaterRipple() {
  // Also clear any legacy detached layers after development hot reload.
  if (typeof document !== "undefined") {
    document.querySelectorAll(".tt-water").forEach(node => node.remove());
  }
}