import { oldTreeTarget } from "../links";

// The former address of the tales, in the 3D tree: its links, kept in bookmarks and messages,
// open the same tale in the reader; without a tale they open the library. No page stays behind.
location.replace(oldTreeTarget(location.search, location.hash));
