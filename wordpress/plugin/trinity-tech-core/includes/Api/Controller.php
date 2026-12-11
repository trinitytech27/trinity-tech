<?php
/**
 * One /api/* endpoint.
 *
 * @package TrinityTech\Core
 */

declare(strict_types=1);

namespace TrinityTech\Core\Api;

use TrinityTech\Core\Http\Request;
use TrinityTech\Core\Http\Response;

defined( 'ABSPATH' ) || exit;

interface Controller {

	/**
	 * Throw Http\HttpError for visitor-safe failures; anything else becomes a generic 500.
	 */
	public function handle( Request $request ): Response;
}
