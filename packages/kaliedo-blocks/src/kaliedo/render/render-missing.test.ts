/**
 * @file Unit tests for drawing the images that the server does not have yet.
 */

/**
 * External dependencies
 */
import { describe, expect, it, vi } from 'vitest';

/**
 * Internal dependencies
 */
import type { Attributes } from '../types';
import type { RenderedImages } from './browser';
import { renderMissingImages, type Dependencies } from './render-missing';

const block = {
	backdrop: 'image',
	mediaId: 7,
	url: 'https://example.com/a.jpg',
	alt: '',
	focalPoint: { x: 0.5, y: 0.5 },
	pattern: 'radial',
	mirrored: false,
	ripple: true,
	glassStrength: 0.45,
	diamondSize: 96,
} as Attributes;

const rendered: RenderedImages = { format: 'webp', images: { 480: 'a' } };

/**
 * Makes the server calls and drawing, as mocks.
 *
 * @param overrides Mocks that replace the defaults.
 * @return The dependencies.
 */
function makeDeps( overrides: Partial< Dependencies > = {} ) {
	const mocks = {
		getStatus: vi
			.fn()
			.mockResolvedValue( { enabled: true, rendered: false } ),
		render: vi.fn().mockResolvedValue( rendered ),
		save: vi.fn().mockResolvedValue( undefined ),
		warn: vi.fn(),
	};

	// The mocks keep their type, so tests can read their calls.
	return { ...mocks, ...overrides } as typeof mocks;
}

describe( 'renderMissingImages', () => {
	it( 'draws a block that has no images and sends them', async () => {
		const deps = makeDeps();

		expect( await renderMissingImages( [ block ], deps ) ).toBe( 1 );
		expect( deps.render ).toHaveBeenCalledWith( block );
		expect( deps.save ).toHaveBeenCalledWith( block, rendered );
		expect( deps.warn ).not.toHaveBeenCalled();
	} );

	it( 'does nothing when Render image is off', async () => {
		const deps = makeDeps( {
			getStatus: vi
				.fn()
				.mockResolvedValue( { enabled: false, rendered: false } ),
		} );

		expect( await renderMissingImages( [ block ], deps ) ).toBe( 0 );
		expect( deps.render ).not.toHaveBeenCalled();
	} );

	it( 'does nothing when the server has the images already', async () => {
		const deps = makeDeps( {
			getStatus: vi
				.fn()
				.mockResolvedValue( { enabled: true, rendered: true } ),
		} );

		expect( await renderMissingImages( [ block ], deps ) ).toBe( 0 );
		expect( deps.render ).not.toHaveBeenCalled();
		expect( deps.save ).not.toHaveBeenCalled();
	} );

	it( 'draws identical blocks once', async () => {
		const deps = makeDeps();

		await renderMissingImages(
			[ block, { ...block }, { ...block, pattern: 'vertical' } ],
			deps
		);

		expect( deps.render ).toHaveBeenCalledTimes( 2 );
	} );

	it( 'warns about a block that fails and carries on with the next', async () => {
		const deps = makeDeps( {
			render: vi
				.fn()
				.mockRejectedValueOnce( new Error( 'Tainted canvas' ) )
				.mockResolvedValue( rendered ),
		} );

		const count = await renderMissingImages(
			[ block, { ...block, mediaId: 8 } ],
			deps
		);

		expect( count ).toBe( 1 );
		expect( deps.warn ).toHaveBeenCalledTimes( 1 );
		expect( deps.warn.mock.calls[ 0 ][ 0 ] ).toContain( 'Tainted canvas' );
	} );

	it( 'warns with the message of a REST error, which is not an Error object', async () => {
		const deps = makeDeps( {
			save: vi
				.fn()
				.mockRejectedValue( { code: 'x', message: 'Not allowed' } ),
		} );

		await renderMissingImages( [ block ], deps );

		expect( deps.warn.mock.calls[ 0 ][ 0 ] ).toContain( 'Not allowed' );
	} );
} );
