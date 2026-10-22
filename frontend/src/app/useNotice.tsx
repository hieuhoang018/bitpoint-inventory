import { useEffect, useState } from "react";

/**
 * Custom hook for managing temporary notifications.
 * Clears notification automatically in 5 secs.
 * 
 * Notice text: Notice text is saved as state called notice.
 * 
 * Setting notice: Notice can be set by
 * showNotice("wanted notice") and it's shown for 5
 * secs.
 * 
 * Clearing notice: Clearing it can be done with
 * clearNotice()
 * 
 * @returns Object that contains the current notice
 * text and functions to show and clear the notice.
 */
export function useNotice() {
    const [notice, setNotice] = useState("");

    useEffect(() => {
        if (!notice) return;

        const timer = window.setTimeout(() => setNotice(""), 5000);

        return () => window.clearTimeout(timer);
    }, [notice]);

    return {
        notice,
        showNotice: setNotice,
        clearNotice: () => setNotice("")
    };
}