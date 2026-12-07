/**
 * @file Calls to the REST API of includes/rest.php.
 */

/**
 * WordPress dependencies
 */
import apiFetch from '@wordpress/api-fetch';

/**
 * Internal dependencies
 */
import type { Attributes } from '../types';
import type { RenderedImages } from './capture';

/**
 * What the server says about the images of a block.
 */
export type Status = {
	/** Whether "Render image" is turned on. */
	enabled: boolean;
	/** Whether the server already has the images. */
	rendered: boolean;
};

/**
 * A block in existing content that has no images.
 */
export type MissingBlock = {
	/** Where the block is, such as the title of its post. */
	title: string;
	attributes: Attributes;
};

/**
 * Lists blocks without images, from one page of posts.
 *
 * @param page Page number, from 1.
 * @return The blocks, and how many pages there are.
 */
export function getMissing( page: number ) {
	return apiFetch< { blocks: MissingBlock[]; pages: number } >( {
		path: `/wp-kaliedo/v1/images/missing?page=${ page }`,
	} );
}

/**
 * Asks whether the images of a block have to be drawn.
 *
 * @param attributes Block attributes.
 * @return What the server says.
 */
export function getStatus( attributes: Attributes ) {
	return apiFetch< Status >( {
		path: '/wp-kaliedo/v1/images/status',
		method: 'POST',
		data: { attributes },
	} );
}

/**
 * Sends the drawn images of a block to the server.
 *
 * @param attributes Block attributes.
 * @param rendered   The drawn images.
 */
export async function saveImages(
	attributes: Attributes,
	rendered: RenderedImages
) {
	await apiFetch( {
		path: '/wp-kaliedo/v1/images',
		method: 'POST',
		data: { attributes, images: rendered },
	} );
}
