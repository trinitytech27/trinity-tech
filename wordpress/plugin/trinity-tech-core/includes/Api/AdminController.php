<?php
/**
 * GET/POST /api/admin and /api/spideyy: owner authentication and every dashboard action.
 *
 * Phase 2 scaffold: routed and origin-checked, answers 503 until ported (phase 6).
 *
 * @package TrinityTech\Core
 */

declare(strict_types=1);

namespace TrinityTech\Core\Api;

defined( 'ABSPATH' ) || exit;

final class AdminController extends PendingController {

	protected function unavailable_message(): string {
		return 'Dedicated Supabase backend is not configured.';
	}
}
