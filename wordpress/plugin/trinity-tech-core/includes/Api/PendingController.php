<?php
/**
 * Base for endpoints that are routed but not ported yet (phase 2 scaffold).
 *
 * It answers 503 with the same kind of friendly message the Node handler uses
 * when its backend is not configured, so the front end shows a clear error
 * instead of failing silently. Each subclass is replaced by the real port in
 * phases 4 to 6.
 *
 * @package TrinityTech\Core
 */

declare(strict_types=1);

namespace TrinityTech\Core\Api;

use TrinityTech\Core\Http\HttpError;
use TrinityTech\Core\Http\Request;
use TrinityTech\Core\Http\Response;

defined( 'ABSPATH' ) || exit;

abstract class PendingController implements Controller {

	abstract protected function unavailable_message(): string;

	public function handle( Request $request ): Response {
		throw new HttpError( 503, $this->unavailable_message() );
	}
}
