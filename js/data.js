/* Aurelia Grand Hotel & Spa — Catalog & Reference Data */

window.HOTEL_DATA = {
  rooms: [
    {
      id: "royal-penthouse",
      name: "Royal Penthouse Suite",
      category: "suites",
      badge: "Signature Suite",
      price: 680,
      size: "118 m²",
      guests: 4,
      bed: "1 King + Lounge Sofa",
      view: "Panoramic Sea",
      image: "assets/images/room-penthouse.jpg",
      shortDesc:
        "Corner cliffside residence with fluted oak paneling, travertine stone soaking bath, and an expansive oceanfront balcony.",
      description:
        "Perched on the highest terrace of Aurelia Grand, the Royal Penthouse Suite delivers uninterrupted coastal horizons through floor-to-ceiling sliding glass. Unwind in a separate living salon, entertain on your private sun deck, and enjoy dedicated butler service throughout your stay.",
      amenities: [
        "Private oceanfront balcony",
        "Dedicated 24/7 butler service",
        "Travertine soaking tub",
        "Complimentary breakfast & aperitivo",
        "Espresso & curated mini-bar",
        "High-speed fiber Wi-Fi"
      ],
      miniAmenities: ["Ocean Balcony", "Butler", "Soaking Tub"]
    },
    {
      id: "ocean-deluxe",
      name: "Ocean View Deluxe Room",
      category: "ocean",
      badge: "Most Popular",
      price: 360,
      size: "48 m²",
      guests: 2,
      bed: "1 King Bed",
      view: "Direct Sea",
      image: "assets/images/room-ocean.jpg",
      shortDesc:
        "Airy plaster walls, sheer linen curtains, and French doors opening onto a sunlit terrace directly above the blue sea.",
      description:
        "Our signature Deluxe Room captures the calm rhythm of the coast. Crafted with natural beige linens, woven cane seating, and warm limestone flooring, every detail invites unhurried mornings watching sailboats drift across the bay.",
      amenities: [
        "Sunlit private sea terrace",
        "Rainfall marble shower",
        "Organic Italian linens",
        "Complimentary breakfast daily",
        "Smart climate & blackout drapes",
        "High-speed fiber Wi-Fi"
      ],
      miniAmenities: ["Sea Terrace", "King Bed", "Rainfall Shower"]
    },
    {
      id: "garden-villa",
      name: "Garden Plunge Pool Villa",
      category: "villas",
      badge: "Private Pool",
      price: 540,
      size: "86 m²",
      guests: 3,
      bed: "1 King + Daybed",
      view: "Cypress Garden",
      image: "assets/images/room-villa.jpg",
      shortDesc:
        "Secluded timber-pergola sanctuary framed by bougainvillea and cypress trees with your own heated turquoise plunge pool.",
      description:
        "Step into total seclusion inside the Garden Plunge Pool Villa. Accessible via a private stone walkway, the villa opens completely onto a shaded pergola deck and heated plunge pool—ideal for honeymooners and quiet retreats.",
      amenities: [
        "Private heated plunge pool",
        "Shaded dining pergola",
        "Indoor-outdoor living room",
        "Evening turndown aromatherapy",
        "In-villa breakfast service",
        "Priority spa booking"
      ],
      miniAmenities: ["Plunge Pool", "Private Garden", "Pergola Deck"]
    },
    {
      id: "horizon-terrace-suite",
      name: "Horizon Terrace Junior Suite",
      category: "suites",
      badge: "New Wing",
      price: 450,
      size: "64 m²",
      guests: 3,
      bed: "1 King Bed",
      view: "Sunset Horizon",
      image: "assets/images/hero-resort.jpg",
      shortDesc:
        "Steps from the infinity pool with expansive glass walls, sunlit limestone terrace, and western sunset views.",
      description:
        "Positioned just above our heated infinity pool, the Horizon Terrace Junior Suite blends indoor minimalism with effortless outdoor lounging. Watch golden hour melt into the Mediterranean directly from your loungers.",
      amenities: [
        "Direct infinity pool access",
        "Oversized sunset loungers",
        "Separate reading alcove",
        "Artisanal bath botanicals",
        "Complimentary late check-out",
        "High-speed fiber Wi-Fi"
      ],
      miniAmenities: ["Pool Access", "Sunset Deck", "Reading Lounge"]
    },
    {
      id: "coastal-spa-suite",
      name: "Thermal Spa Sanctuary Suite",
      category: "ocean",
      badge: "Wellness Retreat",
      price: 490,
      size: "72 m²",
      guests: 2,
      bed: "1 King Bed",
      view: "Sea & Courtyard",
      image: "assets/images/spa-sanctuary.jpg",
      shortDesc:
        "Quiet stone-accented suite featuring private steam shower, daily thermal bath entry, and curated sleep amenities.",
      description:
        "Tailored for deep restoration, the Thermal Spa Sanctuary Suite includes private in-suite steam rituals, guided breathwork audio, botanical herbal teas, and complimentary daily access to the Travertine Thermal Spa.",
      amenities: [
        "Daily thermal bath passes",
        "Private aromatic steam shower",
        "Pillow & herbal tea menu",
        "Yoga mats & wellness kit",
        "Complimentary 30-min massage credit",
        "High-speed fiber Wi-Fi"
      ],
      miniAmenities: ["Spa Access", "Steam Shower", "Wellness Kit"]
    },
    {
      id: "amalfi-estate-villa",
      name: "Two-Bedroom Coastal Estate",
      category: "villas",
      badge: "Family & Groups",
      price: 890,
      size: "145 m²",
      guests: 5,
      bed: "2 King Bedrooms",
      view: "Garden & Sea",
      image: "assets/images/dining-fine.jpg",
      shortDesc:
        "Expansive estate ideal for families or small gatherings, complete with private dining table, chef's pantry, and terrace.",
      description:
        "Thoughtfully arranged for multi-generational stays and milestone trips, the Two-Bedroom Coastal Estate pairs two en-suite king bedrooms with a formal dining lounge suited for private chef dinners at twilight.",
      amenities: [
        "Two en-suite king bedrooms",
        "Private chef dining option",
        "Dedicated concierge host",
        "Complimentary airport transfer",
        "Full wine & espresso bar",
        "Priority poolside cabana"
      ],
      miniAmenities: ["2 Bedrooms", "Private Dining", "Airport Transfer"]
    }
  ],

  offers: [
    {
      id: "direct-escape",
      tag: "Direct Benefit",
      title: "Book Direct & Save 15%",
      desc: "Reserve directly through Aurelia Grand for 15% off flexible suite rates, daily breakfast, and flexible 48-hour cancellation.",
      code: "AURELIA15",
      discountRate: 0.15
    },
    {
      id: "weekend-retreat",
      tag: "Limited Season",
      title: "Coastal Weekend Escape",
      desc: "Take 20% off stays of two nights or more, paired with welcome citrus spritzes on Solstice Rooftop Lounge.",
      code: "ESCAPE20",
      discountRate: 0.20
    },
    {
      id: "honeymoon-bliss",
      tag: "Romance",
      title: "Honeymoon & Anniversary",
      desc: "Enjoy 12% savings, chilled champagne upon arrival, late check-out until 2:00 PM, and candlelit seating at La Terrazza.",
      code: "HONEYMOON",
      discountRate: 0.12
    }
  ],

  promos: {
    AURELIA15: { label: "Direct Booking 15% Off", rate: 0.15 },
    ESCAPE20: { label: "Weekend Escape 20% Off", rate: 0.2 },
    HONEYMOON: { label: "Honeymoon Package 12% Off", rate: 0.12 },
    LONGSTAY: { label: "Extended Stay 25% Off", rate: 0.25 }
  },

  gallery: [
    {
      id: "g1",
      category: "wellness",
      src: "assets/images/hero-resort.jpg",
      title: "Golden Hour Infinity Pool & Sea Terrace"
    },
    {
      id: "g2",
      category: "suites",
      src: "assets/images/room-penthouse.jpg",
      title: "Royal Penthouse Suite — Morning Light"
    },
    {
      id: "g3",
      category: "dining",
      src: "assets/images/dining-fine.jpg",
      title: "La Terrazza Candlelit Tasting Room"
    },
    {
      id: "g4",
      category: "suites",
      src: "assets/images/room-ocean.jpg",
      title: "Ocean View Deluxe Private Balcony"
    },
    {
      id: "g5",
      category: "wellness",
      src: "assets/images/spa-sanctuary.jpg",
      title: "Travertine Indoor Thermal Pool"
    },
    {
      id: "g6",
      category: "suites",
      src: "assets/images/room-villa.jpg",
      title: "Garden Plunge Pool Villa Deck"
    }
  ],

  inquiryOptions: {
    dining: {
      eyebrow: "Culinary Reservation",
      title: "Reserve a Table",
      label: "Select Venue",
      submit: "Confirm Table Request",
      options: [
        "La Terrazza Fine Dining",
        "Solstice Rooftop Lounge",
        "Olive Grove Conservatory"
      ]
    },
    spa: {
      eyebrow: "Wellness & Experiences",
      title: "Book Spa or Experience",
      label: "Select Treatment / Experience",
      submit: "Request Appointment",
      options: [
        "Mediterranean Salt Stone Ritual (90 min · $240)",
        "Citrus & Neroli Renewal Facial (75 min · $195)",
        "Couples Thermal Bath Sanctuary (120 min · $320)",
        "Private Sunset Yacht Charter (3 hrs · $680)"
      ]
    },
    event: {
      eyebrow: "Private Gatherings",
      title: "Inquire About Events",
      label: "Occasion Type",
      submit: "Submit Event Inquiry",
      options: [
        "Destination Wedding & Reception",
        "Executive Retreat / Offsite",
        "Milestone Celebration Dinner",
        "Full Villa Buyout"
      ]
    }
  }
};
