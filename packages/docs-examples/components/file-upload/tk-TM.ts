import type { KbqMultipleFileUploadLocaleConfiguration } from '@koobiq/components/core';

/**
 * Mirrors the strings the library ships for `tk-TM` rather than inventing new ones — the example only
 * needs a complete entry for every locale the picker offers.
 */
export const tkTMFileUploadLocaleData: KbqMultipleFileUploadLocaleConfiguration = {
    captionText: 'Şu ýere geçiriň ýa-da {{ browseLink }}',
    captionTextOnlyFolder: 'Şu ýere geçiriň ýa-da {{ browseLinkFolder }}',
    captionTextWithFolder: 'Şu ýere geçiriň ýa-da {{ browseLink }} ýa-da {{ browseLinkFolderMixed }}',
    captionTextWhenSelected: 'Ýene geçiriň ýa-da {{ browseLink }}',
    captionTextForCompactSize: 'Faýllary geçiriň ýa-da {{ browseLink }}',
    browseLink: 'saýlaň',
    browseLinkFolder: 'bukja',
    browseLinkFolderMixed: 'bukja',
    title: 'Faýl ýükläň',
    remove: 'Aýyr'
};
