<?php
/**
 * Immutable view of the current API request.
 *
 * @package TrinityTech\Core
 */

declare(strict_types=1);

namespace TrinityTech\Core\Http;

defined( 'ABSPATH' ) || exit;

final class Request {

	/** Same cap as the Node handler and the Edge adapter. */
	public const MAX_BODY_BYTES = 4400000;

	/**
	 * @param array<string,string> $headers Lower-cased header names.
	 * @param array<string,mixed>  $body    Decoded JSON body (POST only).
	 * @param array<string,string> $cookies Raw cookie values.
	 */
	public function __construct(
		public string $method,
		public string $endpoint,
		public array $headers,
		public array $body,
		public array $cookies
	) {}

	public static function from_globals( string $endpoint ): self {
		$method  = strtoupper( isset( $_SERVER['REQUEST_METHOD'] ) ? sanitize_key( wp_unslash( $_SERVER['REQUEST_METHOD'] ) ) : 'GET' );
		$headers = self::headers();
		$body    = 'POST' === $method ? self::json_body() : array();

		$cookies = array();
		foreach ( $_COOKIE as $name => $value ) { // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
			if ( is_string( $name ) && is_string( $value ) ) {
				$cookies[ $name ] = wp_unslash( $value );
			}
		}

		return new self( $method, $endpoint, $headers, $body, $cookies );
	}

	public function header( string $name ): string {
		return $this->headers[ strtolower( $name ) ] ?? '';
	}

	public function action(): string {
		$action = $this->body['action'] ?? '';
		return is_string( $action ) ? $action : '';
	}

	/** @return array<string,string> */
	private static function headers(): array {
		$out = array();
		foreach ( $_SERVER as $key => $value ) { // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
			if ( ! is_string( $value ) ) {
				continue;
			}
			if ( 0 === strpos( $key, 'HTTP_' ) ) {
				$out[ strtolower( str_replace( '_', '-', substr( $key, 5 ) ) ) ] = $value;
			} elseif ( 'CONTENT_TYPE' === $key || 'CONTENT_LENGTH' === $key ) {
				$out[ strtolower( str_replace( '_', '-', $key ) ) ] = $value;
			}
		}
		return $out;
	}

	/** @return array<string,mixed> */
	private static function json_body(): array {
		$length = isset( $_SERVER['CONTENT_LENGTH'] ) ? (int) $_SERVER['CONTENT_LENGTH'] : 0;
		if ( $length > self::MAX_BODY_BYTES ) {
			throw new HttpError( 413, 'Request too large.' );
		}
		$stream = fopen( 'php://input', 'rb' );
		$raw    = false === $stream ? '' : (string) stream_get_contents( $stream, self::MAX_BODY_BYTES + 1 );
		if ( false !== $stream ) {
			fclose( $stream );
		}
		if ( strlen( $raw ) > self::MAX_BODY_BYTES ) {
			throw new HttpError( 413, 'Request too large.' );
		}
		if ( '' === trim( $raw ) ) {
			return array();
		}
		$data = json_decode( $raw, true, 64 );
		if ( ! is_array( $data ) ) {
			throw new HttpError( 400, 'Invalid request. Please check the supplied information.' );
		}
		return $data;
	}
}
