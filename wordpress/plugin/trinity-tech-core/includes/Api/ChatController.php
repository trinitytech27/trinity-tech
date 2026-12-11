<?php
/**
 * GET/POST /api/chat: Spideyy assistant (OpenAI with the rule-based fallback).
 *
 * Phase 2 scaffold: routed and origin-checked, answers 503 until ported (phase 4-5).
 *
 * @package TrinityTech\Core
 */

declare(strict_types=1);

namespace TrinityTech\Core\Api;

defined( 'ABSPATH' ) || exit;

final class ChatController extends PendingController {

	protected function unavailable_message(): string {
		return 'Spideyy is currently offline. You can share your project requirements directly through our Project page.';
	}
}
