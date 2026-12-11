<?php
/**
 * GET /api/site: public site content.
 *
 * Contract (unchanged): {"site": {...published, non-retired projects...}, "backendReady": bool}
 *
 * @package TrinityTech\Core
 */

declare(strict_types=1);

namespace TrinityTech\Core\Api;

use TrinityTech\Core\Config;
use TrinityTech\Core\Content\SiteRepository;
use TrinityTech\Core\Http\HttpError;
use TrinityTech\Core\Http\Request;
use TrinityTech\Core\Http\Response;

defined( 'ABSPATH' ) || exit;

final class SiteController implements Controller {

	public function handle( Request $request ): Response {
		if ( 'GET' !== $request->method ) {
			throw new HttpError( 404, 'Not found.' );
		}
		return Response::json(
			200,
			array(
				'site'         => SiteRepository::public_site(),
				'backendReady' => Config::backend_ready(),
			)
		);
	}
}
