// Place any global data in this file.
// Yahan se brand name, WhatsApp number, referral codes waghera badlein.

export const SITE_TITLE = "Mehfil Invites"; // TODO: apna brand name likhein
export const SITE_DESCRIPTION =
	"Digital invitation websites, envelope invitations and e-cards for weddings and celebrations.";

// Country code ke saath, bina + ya space ke. Misal: 923001234567
export const WHATSAPP_NUMBER = "920000000000"; // TODO: apna WhatsApp number likhein

export const TICKER_ITEMS = [
	"✨ Digital invitations for every celebration",
	"💍 Wedding · Nikkah · Mayun · Mehndi · Baraat · Walima",
	"🎂 Birthday · Aqeeqah · Baby announcements",
	"📲 Custom designs available on request",
];

export const OCCASIONS = [
	"Wedding",
	"Nikkah",
	"Mayun",
	"Mehndi",
	"Baraat",
	"Walima",
	"Engagement",
	"Bridal Shower",
	"Baat Pakki",
	"Birthday",
	"Aqeeqah",
	"Baby Announcement",
];

export type CategoryId = "website" | "envelope" | "ecard" | "board";

export const CATEGORIES: { id: CategoryId; label: string; href: string; blurb: string }[] = [
	{
		id: "envelope",
		label: "Envelope Invitations",
		href: "/envelope-invitations",
		blurb: "Guests tap an envelope and your event cards slide out one after another.",
	},
	{
		id: "website",
		label: "Website Invitations",
		href: "/catalogue",
		blurb: "One link with timings, venue maps and every detail your guests need.",
	},
	{
		id: "ecard",
		label: "E-Cards",
		href: "/e-cards",
		blurb: "Simple, shareable cards for WhatsApp status, groups and stories.",
	},
	{
		id: "board",
		label: "Welcome Boards",
		href: "/welcome-boards",
		blurb: "Printable boards to greet guests at the entrance of your event.",
	},
];

// Referral codes: code -> customer discount in percent.
// Note: ye list website ke code me hoti hai, isliye koi bhi dekh sakta hai. Sirf chhote discounts ke liye theek hai.
export const REFERRAL_CODES: Record<string, number> = {
	WELCOME5: 5,
	SAMPLE10: 10,
};

export const AFFILIATE_RATE = 15; // percent commission

export const SOCIAL_LINKS = [
	{ label: "Instagram", href: "https://www.instagram.com/" },
	{ label: "Facebook", href: "https://www.facebook.com/" },
	{ label: "TikTok", href: "https://www.tiktok.com/" },
	{ label: "YouTube", href: "https://www.youtube.com/" },
]; // TODO: apne profile links lagayein

export function waLink(text = "Hi, I would like to know more about your invitations.") {
	return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}
