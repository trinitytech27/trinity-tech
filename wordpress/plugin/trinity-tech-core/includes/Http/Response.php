<?php
/**
 * JSON responses for /api/*: never cached, never indexed.
 *
 * @package TrinityTech\Core
 */

declare(strict_types=1);

namespace TrinityTech\Core\Http;

defined( 'ABSPATH' ) || exit;

final class Response {

	/**
	 * @param array<string,mixed>  $body
	 * @param array<string,string> $headers Extra headers.
	 * @param string[]             $cookies Full Set-Cookie values.
	 */
	public function __construct(
		public int $status,
		public array $body,
		public array $headers = array(),
		public array $cookies = array()
	) {}

	/** @param array<string,mixed> $body */
	public static function json( int $status, array $body ): self {
		return new self( $status, $body );
	}

	public static function no_content( int $status = 204 ): self {
		return new self( $status, array() );
	}

	public function with_header( string $name, string $value ): self {
		return new self( $this->status, $this->body, array_merge( $this->headers, array( $name => $value ) ), $this->cookies );
	}

	public function with_cookie( string $set_cookie ): self {
		return new self( $this->status, $this->body, $this->headers, array_merge( $this->cookies, array( $set_cookie ) ) );
	}

	/** Sends and terminates the request. */
	public function send(): void {
		self::no_cache();
		status_header( $this->status );
		header( 'Content-Type: application/json; charset=utf-8' );
		header( 'X-Robots-Tag: noindex, nofollow, noarchive' );
		foreach ( $this->headers as $name => $value ) {
			header( $name . ': ' . $value );
		}
		foreach ( $this->cookies as $cookie ) {
			header( 'Set-Cookie: ' . $cookie, false );
		}
		if ( 204 !== $this->status ) {
			echo wp_json_encode( (object) $this->body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE );
		}
		exit;
	}

	/** Defeat WordPress, plugin and host page caches for this response. */
	public static function no_cache(): void {
		if ( ! defined( 'DONOTCACHEPAGE' ) ) {
			define( 'DONOTCACHEPAGE', true );
		}
		nocache_headers();
		header( 'Cache-Control: no-store, no-cache, must-revalidate, max-age=0, private' );
	}
}
