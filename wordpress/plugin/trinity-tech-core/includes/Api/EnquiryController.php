<?php
/**
 * POST /api/enquiry: save an enquiry, issue a TT- tracking code, send notifications.
 *
 * Phase 2 scaffold: routed and origin-checked, answers 503 until ported (phase 4-5).
 *
 * @package TrinityTech\Core
 */

declare(strict_types=1);

namespace TrinityTech\Core\Api;

defined( 'ABSPATH' ) || exit;

final class EnquiryController extends PendingController {

	protected function unavailable_message(): string {
		return 'Enquiries are not connected yet. Please email the business.';
	}
}
