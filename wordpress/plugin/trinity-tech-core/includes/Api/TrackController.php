<?php
/**
 * POST /api/track: verify (code + email) and status (token) for the public tracker.
 *
 * Phase 2 scaffold: routed and origin-checked, answers 503 until ported (phase 4-5).
 *
 * @package TrinityTech\Core
 */

declare(strict_types=1);

namespace TrinityTech\Core\Api;

defined( 'ABSPATH' ) || exit;

final class TrackController extends PendingController {

	protected function unavailable_message(): string {
		return 'Tracking service is temporarily unavailable. Please email the business.';
	}
}
