/*
 * Everything the café may want to change lives in this file.
 *
 * Menu items and prices: Zomato online-ordering menu, checked December 2026.
 * Rating, review count and topic counts: Google Maps, December 2026.
 */

export const cafe = {
  phone: '+919373401414',
  phoneLabel: '093734 01414',
  opens: 11, // 24h clock, every day
  closes: 22,
  links: {
    maps: 'https://www.google.com/maps/search/?api=1&query=The%20Lolo%20Cafe%20Nashik',
    zomato: 'https://www.zomato.com/nashik/the-lolo-cafe-college-road/order',
    book: 'https://www.zomato.com/nashik/the-lolo-cafe-college-road/book',
    instagram: 'https://www.instagram.com/the.lolocafe/',
  },
};

/** Dishes in the colouring-in section. `wash` tints the page as you paint. */
export const dishes = [
  {
    id: 'pizza',
    name: 'Exotic Veggie Pizza',
    price: '₹410',
    text: 'Ten inches, thin crust, with zucchini, bell peppers and mushroom.',
    wash: '#ffe08a',
    size: [1500, 1125],
  },
  {
    id: 'icetea',
    name: 'Mint & Lemon Cooler',
    price: 'Ask for today’s',
    text: 'Tall, fizzy and very red, on the noughts and crosses table.',
    wash: '#ffb8a8',
    size: [1200, 1600],
  },
  {
    id: 'shake',
    name: 'Ice-cream Shake',
    price: 'from ₹190',
    text: 'Served in a jar under whipped cream. Black current, Kit-Kat, Biscoff and five more.',
    wash: '#e5cdb9',
    size: [1200, 1600],
  },
  {
    id: 'cappuccino',
    name: 'Cappuccino',
    price: '₹150',
    text: 'An espresso shot blended from arabica and robusta, under a deep cap of foam.',
    wash: '#f3d3ad',
    size: [1200, 1600],
  },
  {
    id: 'latte',
    name: 'Iced Coffee',
    price: 'from ₹160',
    text: 'This one wears a scoop of ice cream. Hazelnut, toffee and Vietnamese are on the menu too.',
    wash: '#bfe3d8',
    size: [1200, 1600],
  },
  {
    id: 'fondue',
    name: 'Cheese Fondue',
    price: 'Ask in store',
    text: 'A pot of molten cheese with nachos, broccoli, baby corn and peppers to dunk.',
    wash: '#d9eeb0',
    size: [1080, 1920],
  },
];

/** One entry per page of the menu book. */
export const menuPages = [
  {
    tab: 'Pizza',
    groups: [
      {
        title: 'Pizza 10"',
        items: [
          ['Margherita', 285],
          ['Onion Capsicum', 310],
          ['Cheese Mushroom', 325],
          ['Golden Hour', 340],
          ['Peri Peri Baby Corn', 340],
          ['Red Paprika Paneer', 340],
          ['Barbeque Paneer', 365],
          ['Schezwan Paneer', 365],
          ['Tandoori Paneer', 365],
          ['Florentine', 380],
          ['Exotic Veggie', 410],
          ['Quattro Formaggi', 480],
        ],
      },
    ],
  },
  {
    tab: 'Pasta',
    groups: [
      {
        title: 'Pasta',
        items: [
          ['Alfredo, corn or mushroom', 270],
          ['Arrabiata', 320],
          ['Pink Sauce', 340],
          ['Pesto (contains nuts)', 400],
        ],
      },
      {
        title: 'Garlic Bread',
        items: [
          ['Butter Garlic Bread', 190],
          ['Cheese Garlic Bread', 200],
          ['K.G.B. Korean Garlic Bread', 230],
        ],
      },
    ],
  },
  {
    tab: 'Calzone',
    groups: [
      {
        title: 'Calzone',
        items: [
          ['Neapolitan', 270],
          ['Stuffed Veggie', 270],
          ['Creamy Mushroom', 310],
          ['Pizza Calzone', 320],
          ['Corn, Spinach & Ricotta', 340],
        ],
      },
      {
        title: 'Bruschetta',
        items: [
          ['Cheese Chilli', 210],
          ['Classic', 240],
          ['Cheesy Vegetable', 240],
        ],
      },
    ],
  },
  {
    tab: 'Burgers',
    groups: [
      {
        title: 'Burger + Fries',
        items: [
          ['Aloo Tikki', 130],
          ['Veg King (double patty)', 180],
          ['Paneer Patty', 200],
        ],
      },
      {
        title: 'Footlong',
        items: [
          ['Italian Veggie', 190],
          ['Hara Bhara Kabab', 210],
          ['Paneer Tikka', 210],
        ],
      },
    ],
  },
  {
    tab: 'Coffee',
    groups: [
      {
        title: 'Coffee',
        items: [
          ['Hot Americano', 100],
          ['Cappuccino', 150],
          ['Iced Americano', 160],
          ['Cold Coffee', 190],
          ['Latte', 210],
          ['Vietnamese Coffee', 230],
          ['Hot Chocolate', 250],
          ['Iced Toffee Latte', 250],
          ['Iced Vietnamese Latte', 250],
          ['Irish Coffee', 250],
          ['Hazelnut Iced Latte', 270],
        ],
      },
    ],
  },
  {
    tab: 'Shakes',
    groups: [
      {
        title: 'Ice-cream Shakes',
        items: [
          ['Black Current', 190],
          ['Chocolate', 210],
          ['Oreo', 250],
          ['Fresh Mango (in season)', 260],
          ['Kit-Kat', 270],
          ['Nutella', 270],
          ['Biscoff', 280],
          ['Tiramisu', 280],
        ],
      },
    ],
  },
];

/** How often each topic comes up in Google reviews. */
export const topics = [
  ['ambience', 45],
  ['pizza', 16],
  ['cold coffee', 5],
  ['cute café', 4],
  ['alfredo pasta', 3],
  ['cheese fondue', 3],
  ['cheesecake', 3],
  ['bruschetta', 3],
];

export const rooms = [
  { id: 'banquette', label: 'The long banquette', alt: 'White banquette with black piping under painted arches, with white café chairs', pos: '50% 60%' },
  { id: 'portrait', label: 'The flower-crown wall', alt: 'Line-drawn portrait of a woman with flowers in her hair, inside a painted arch', pos: '42% 30%' },
  { id: 'chess', label: 'The chess table', alt: 'Table printed with a chessboard, beside the illustrated wall', pos: '60% 75%' },
  { id: 'armchair', label: 'The window seat', alt: 'Winged white armchair with black piping beside the painted curtain', pos: '40% 80%' },
  { id: 'window', label: 'From the street', alt: 'The lit café seen through its window at night, with red flowers in front', pos: '40% 60%' },
];
