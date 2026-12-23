// Keep in sync with the photo_url rule in UpdateResumeRequest.
const DRIVE_FILE = /^https:\/\/drive\.google\.com\/(?:file\/(?:u\/\d+\/)?d\/|(?:open|uc|thumbnail)\?(?:[^#]*&)?id=)([\w-]{10,})/;

/**
 * Turns a Google Drive share link into an address an <img> can load, or null
 * when it isn't a link to a Drive file. The file must be shared with
 * "Anyone with the link".
 */
export function driveImageUrl(link: string): string | null {
    const id = driveFileId(link);
    return id ? `https://drive.google.com/thumbnail?id=${id}&sz=w600` : null;
}

/** The Drive file id in a share link, or null. */
export function driveFileId(link: string): string | null {
    return link.trim().match(DRIVE_FILE)?.[1] ?? null;
}
