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
import type { RenderedImages } from './encode';
import {
	queueMissingImages,
	renderMissingImages,
	type Dependencies,
} from './render-missing';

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
		start: vi.fn(),
		finish: vi.fn(),
	};

	// The mocks keep their type, so tests can read their calls.
	return { ...mocks, ...overrides } as typeof mocks;
}

describe( 'renderMissingImages', () => {
	it( 'draws and sends each different block once, between start and finish', async () => {
		const deps = makeDeps();
		const other: Attributes = { ...block, pattern: 'vertical' };

		expect(
			await renderMissingImages( [ block, { ...block }, other ], deps )
		).toBe( 2 );
		expect( deps.save ).toHaveBeenCalledWith( block, rendered );
		expect( deps.render ).toHaveBeenCalledTimes( 2 );
		expect( deps.start ).toHaveBeenCalledTimes( 1 );
		expect( deps.finish ).toHaveBeenCalledWith( true );
		expect( deps.warn ).not.toHaveBeenCalled();
	} );

	it.each( [
		[ 'Render image is off', { enabled: false, rendered: false } ],
		[ 'the server has the images', { enabled: true, rendered: true } ],
	] )( 'does nothing when %s', async ( reason, status ) => {
		const deps = makeDeps( {
			getStatus: vi.fn().mockResolvedValue( status ),
		} );

		expect( await renderMissingImages( [ block ], deps ) ).toBe( 0 );
		expect( deps.render ).not.toHaveBeenCalled();
		expect( deps.start ).not.toHaveBeenCalled();
		expect( deps.finish ).not.toHaveBeenCalled();
	} );

	it( 'warns about blocks that fail, and carries on with the others', async () => {
		const deps = makeDeps( {
			save: vi
				.fn()
				.mockRejectedValueOnce( new Error( 'Offline' ) )
				// A REST error is not an Error object.
				.mockRejectedValueOnce( { message: 'Not allowed' } )
				.mockResolvedValue( undefined ),
		} );

		const count = await renderMissingImages(
			[ block, { ...block, mediaId: 8 }, { ...block, mediaId: 9 } ],
			deps
		);

		expect( count ).toBe( 1 );
		expect( deps.warn.mock.calls[ 0 ][ 0 ] ).toContain( 'Offline' );
		expect( deps.warn.mock.calls[ 1 ][ 0 ] ).toContain( 'Not allowed' );
		expect( deps.finish ).toHaveBeenCalledWith( false );
	} );
} );

describe( 'queueMissingImages', () => {
	it( 'waits for the run before it, so the same images are not drawn twice', async () => {
		// The server has the images once they are saved.
		let saved = false;
		const deps = makeDeps( {
			getStatus: vi.fn( async () => ( {
				enabled: true,
				rendered: saved,
				widths: [],
			} ) ),
			save: vi.fn( async () => {
				saved = true;
			} ),
		} );

		const counts = await Promise.all( [
			queueMissingImages( [ block ], deps ),
			queueMissingImages( [ block ], deps ),
		] );

		expect( counts ).toEqual( [ 1, 0 ] );
		expect( deps.render ).toHaveBeenCalledTimes( 1 );
	} );
} );
