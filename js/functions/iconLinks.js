const getUrlData = (url) => {
    try {
        const parsedUrl = new URL(url);

        return {
            hostname: parsedUrl.hostname,
            favicon: new URL("/favicon.ico", parsedUrl).href,
        };
    } catch {
        return {
            hostname: "",
            favicon: "",
        };
    }
}

export function getLinkIcons(url) {
    const { hostname, favicon } = getUrlData(url);

    const icons = {
        google: hostname
            ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=64`
            : "",
        favicon,
    };
    return icons;
}