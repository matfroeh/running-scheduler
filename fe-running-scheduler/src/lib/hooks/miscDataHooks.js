import { useLocation } from "react-router";

export function useCurrentPath() {
    const location = useLocation();
    const currentPath = location.pathname;
    return { currentPath };
}
