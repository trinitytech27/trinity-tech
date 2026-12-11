<?php
/**
 * An error whose message is safe to show to the visitor (same as fail() in handler.mjs).
 *
 * @package TrinityTech\Core
 */

declare(strict_types=1);

namespace TrinityTech\Core\Http;

defined( 'ABSPATH' ) || exit;

final class HttpError extends \RuntimeException {

	public function __construct( private int $status, string $message ) {
		parent::__construct( $message );
	}

	public function status(): int {
		return $this->status;
	}
}
