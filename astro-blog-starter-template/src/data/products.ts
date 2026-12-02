import type { CategoryId } from "../consts";

export interface Product {
	slug: string;
	name: string;
	category: CategoryId;
	price: number; // Rs.
	image: string;
	occasions: string[];
	description: string;
	features: string[];
	from?: boolean; // price is a starting price
	form?: "envelope"; // uses the full order form (/customize-envelope)
	demo?: string; // link to a live demo
}

// Prices aur images placeholder hain. Apni images /public me daal kar yahan path badlein.
const img = (n: number) => `/blog-placeholder-${n}.jpg`;

export const products: Product[] = [
	// ---- Website invitations ----
	{ slug: "gulnaar", name: "Gulnaar", category: "website", price: 5999, image: img(1), occasions: ["Wedding", "Walima", "Engagement"], description: "A soft floral website invitation with a countdown, event schedule and a map for every venue.", features: ["Countdown to the big day", "Event-wise schedule", "Google Maps buttons", "RSVP on WhatsApp"] },
	{ slug: "zebaish", name: "Zebaish", category: "website", price: 5999, image: img(2), occasions: ["Nikkah", "Wedding"], description: "A calm, elegant layout made for Nikkah ceremonies and small family gatherings.", features: ["Dua or verse section", "Event-wise schedule", "Venue map", "Background music option"] },
	{ slug: "mehrunnisa", name: "Mehrunnisa", category: "website", price: 6999, image: img(3), occasions: ["Mehndi", "Mayun", "Wedding"], description: "Bright and festive, built for Mehndi and Mayun nights with a gallery and dress-code notes.", features: ["Photo gallery", "Dress-code section", "Event-wise schedule", "RSVP on WhatsApp"] },
	{ slug: "nigaar", name: "Nigaar", category: "website", price: 6999, image: img(4), occasions: ["Baraat", "Wedding", "Walima"], description: "A bold design for the Baraat and Walima, with separate cards for each function.", features: ["Separate card per function", "Countdown", "Venue directions", "Guest message box"] },
	{ slug: "sitara", name: "Sitara", category: "website", price: 4999, image: img(5), occasions: ["Birthday", "Baby Announcement", "Aqeeqah"], description: "A playful page for birthdays, new arrivals and Aqeeqah gatherings.", features: ["Photo of the little star", "Date, time and venue", "RSVP on WhatsApp", "Share-friendly link"] },
	{ slug: "rahat", name: "Rahat", category: "website", price: 4999, image: img(1), occasions: ["Bridal Shower", "Baat Pakki", "Engagement"], description: "A light, modern page for smaller functions like bridal showers and Baat Pakki.", features: ["Short and simple layout", "Venue map", "RSVP on WhatsApp", "Ready in a day"] },

	// ---- Envelope invitations ----
	{ slug: "haya", name: "Haya", category: "envelope", price: 3999, from: true, form: "envelope", demo: "/demo-haya", image: "/haya-envelope-cover.jpg", occasions: ["Wedding", "Nikkah", "Mehndi", "Baraat", "Walima", "Engagement"], description: "A green velvet envelope with gold embroidery. Guests tap it, the flap opens and every event card rises out for them to swipe and read.", features: ["Animated envelope with a wax seal", "One card for every event you choose", "Optional greeting card with each guest's name and seats", "Optional reception hosts card", "Separate links for different guest groups"] },
	{ slug: "noor-e-ain", name: "Noor-e-Ain", category: "envelope", price: 8499, image: img(3), occasions: ["Wedding", "Nikkah", "Walima"], description: "An envelope that opens with a tap and reveals each event card one by one.", features: ["Animated envelope", "Up to 5 event cards", "Background music option", "Greeting cards add-on"] },
	{ slug: "lamha", name: "Lamha", category: "envelope", price: 8499, image: img(4), occasions: ["Mehndi", "Mayun", "Baraat"], description: "A colourful envelope experience designed for the pre-wedding functions.", features: ["Animated envelope", "Up to 5 event cards", "Photo on the cover", "RSVP on WhatsApp"] },
	{ slug: "sehar", name: "Sehar", category: "envelope", price: 7999, image: img(5), occasions: ["Engagement", "Baat Pakki", "Bridal Shower"], description: "A gentle morning-light theme for engagements and family introductions.", features: ["Animated envelope", "Up to 3 event cards", "Venue map", "Share-friendly link"] },

	// ---- E-cards ----
	{ slug: "qurbat", name: "Qurbat", category: "ecard", price: 799, image: img(2), occasions: ["Wedding", "Nikkah"], description: "A single elegant card sized for WhatsApp status and group chats.", features: ["Portrait format", "Delivered as image and PDF", "Two free edits"] },
	{ slug: "ruhi", name: "Ruhi", category: "ecard", price: 799, image: img(3), occasions: ["Mehndi", "Mayun"], description: "A lively e-card with a festive pattern for pre-wedding events.", features: ["Portrait format", "Delivered as image and PDF", "Two free edits"] },
	{ slug: "aarzoo", name: "Aarzoo", category: "ecard", price: 999, image: img(4), occasions: ["Birthday", "Baby Announcement"], description: "A cheerful card to announce a birthday or welcome a new baby.", features: ["Square and portrait sizes", "Delivered as image and PDF", "Two free edits"] },
	{ slug: "jashan", name: "Jashan", category: "ecard", price: 999, image: img(5), occasions: ["Aqeeqah", "Walima", "Engagement"], description: "A graceful all-purpose card for family celebrations.", features: ["Portrait format", "Delivered as image and PDF", "Two free edits"] },

	// ---- Welcome boards ----
	{ slug: "khush-aamdeed", name: "Khush Aamdeed", category: "board", price: 1499, image: img(1), occasions: ["Wedding", "Walima", "Nikkah"], description: "A classic welcome board with the couple's names and the event date.", features: ["Print-ready file", "Standard board sizes", "One free revision"] },
	{ slug: "maheen", name: "Maheen", category: "board", price: 1499, image: img(2), occasions: ["Mehndi", "Mayun", "Baraat"], description: "A colourful board that sets the mood at the entrance of your function.", features: ["Print-ready file", "Standard board sizes", "One free revision"] },
	{ slug: "anmol", name: "Anmol", category: "board", price: 1299, image: img(4), occasions: ["Birthday", "Aqeeqah", "Baby Announcement"], description: "A cute, simple board for birthdays and baby celebrations.", features: ["Print-ready file", "Standard board sizes", "One free revision"] },
];

export const customizeUrl = (p: Product) =>
	p.form === "envelope" ? `/customize-envelope?design=${p.slug}` : `/customize?design=${p.slug}`;
export const getProduct = (slug: string) => products.find((p) => p.slug === slug);
export const formatPrice = (n: number, from = false) => (from ? "From " : "") + "Rs. " + n.toLocaleString("en-US");
