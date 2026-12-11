/** Every export of the React site's static content modules, for data/content.json. */
import * as content from "../../../src/content";
import * as booking from "../../../src/booking";

export default { ...content, booking: { ...booking } };
