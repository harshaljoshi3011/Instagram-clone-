import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { randomUUID, scryptSync } from 'node:crypto';
import path from 'node:path';

const STORE_PATH = path.join(process.cwd(), 'data', 'local-store.json');
let writeQueue = Promise.resolve();
let initialization;

const FIRST_NAMES = ['Aarav', 'Aditi', 'Ananya', 'Arjun', 'Diya', 'Ishaan', 'Kabir', 'Meera', 'Neha', 'Rohan'];
const LAST_NAMES = ['Agarwal', 'Bansal', 'Desai', 'Gupta', 'Iyer', 'Joshi', 'Kapoor', 'Mehta', 'Nair', 'Shah'];
const AVATARS = [
  'https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?w=150',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
];
const POST_IMAGES = [
  'photo-1493976040374-85c8e12f0c0e',
  'photo-1555066931-4365d14bab8c',
  'photo-1518770660439-4636190af475',
  'photo-1564507592333-c60657eea523',
  'photo-1506744038136-46273834b3fb',
  'photo-1517694712202-14dd9538aa97',
  'photo-1469474968028-56623f02e42e',
  'photo-1558655146-d09347e92766',
];
const CAPTIONS = [
  'Little moments, big memories ✨',
  'A perfect day to explore India 🇮🇳',
  'Weekend scenes with my favourite people 📸',
  'Finding beauty in the everyday 🌿',
  'Good food, better company 🍜',
  'A little sunshine goes a long way ☀️',
  'Somewhere between plans and adventures ✨',
  'Collecting memories, not things 💛',
];
const LOCATIONS = ['Mumbai, India', 'Delhi, India', 'Jaipur, India', 'Pune, India', 'Bengaluru, India', 'Kochi, India', 'Goa, India', 'Hyderabad, India'];

function seedUsers() {
  const salt = 'instagram-demo-seed';
  const passwordHash = `scrypt$${salt}$${scryptSync('instagram', salt, 64).toString('hex')}`;
  const knownUsers = [
    { id: '11111111-1111-1111-1111-111111111111', username: 'riya.sharma', fullName: 'Vanshika', avatar: AVATARS[0] },
    { id: '22222222-2222-2222-2222-222222222222', username: 'maya_travels', fullName: 'Maya Sharma', avatar: AVATARS[1] },
    { id: '33333333-3333-3333-3333-333333333333', username: 'alex.codes', fullName: 'Alex Verma', avatar: AVATARS[2] },
  ].map((user) => ({ ...user, passwordHash }));

  const generatedUsers = [];
  for (const firstName of FIRST_NAMES) {
    for (const lastName of LAST_NAMES) {
      if (generatedUsers.length === 97) break;
      const index = generatedUsers.length + 1;
      generatedUsers.push({
        id: randomUUID(),
        username: `${firstName}.${lastName}.${String(index).padStart(2, '0')}`.toLowerCase(),
        fullName: `${firstName} ${lastName}`,
        avatar: AVATARS[(index + 2) % AVATARS.length],
        passwordHash,
      });
    }
    if (generatedUsers.length === 97) break;
  }
  return [...knownUsers, ...generatedUsers];
}

function seedPosts(users) {
  const posts = [
    {
      id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      username: 'maya_travels',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
      image: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800',
      caption: 'Golden hour hitting the temples just right ✨ #kyoto #travel',
      location: 'Kyoto, Japan',
      baseLikes: 1284,
      createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
      username: 'alex.codes',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      image: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800',
      caption: 'Late night debugging session fueled by espresso ☕💻',
      location: 'Pune, India',
      baseLikes: 842,
      createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
      username: 'riya.sharma',
      avatar: 'https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?w=150',
      image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800',
      caption: 'Building something new. Small details make the biggest difference.',
      location: 'Bengaluru, India',
      baseLikes: 2156,
      createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    },
  ];
  for (let index = 3; index < 1000; index += 1) {
    const owner = users[index % users.length];
    posts.push({
      id: `seed-post-${String(index + 1).padStart(4, '0')}`,
      username: owner.username,
      avatar: owner.avatar,
      image: `https://images.unsplash.com/${POST_IMAGES[index % POST_IMAGES.length]}?w=800`,
      caption: `${CAPTIONS[index % CAPTIONS.length]} #${owner.username.replace(/[._]/g, '')}`,
      location: LOCATIONS[index % LOCATIONS.length],
      baseLikes: (index * 47) % 5000,
      createdAt: new Date(Date.now() - (index % 30) * 24 * 60 * 60 * 1000).toISOString(),
    });
  }
  return posts;
}

const initialState = () => {
  const users = seedUsers();
  return {
  users,
  posts: seedPosts(users),
  likes: [],
  saves: [],
  comments: [
    { id: 'comment-1', postId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', username: 'alex.codes', text: 'Unreal lighting! Which camera did you use?', createdAt: new Date().toISOString() },
    { id: 'comment-2', postId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', username: 'riya.sharma', text: 'Adding this to my travel list 🙌', createdAt: new Date().toISOString() },
    { id: 'comment-3', postId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', username: 'maya_travels', text: 'The most relatable setup 😄', createdAt: new Date().toISOString() },
  ],
  messages: [
    { id: 'message-1', sender: 'maya_travels', recipient: 'riya.sharma', text: 'Those Kyoto photos look amazing!', createdAt: new Date(Date.now() - 10 * 60 * 1000).toISOString() },
    { id: 'message-2', sender: 'riya.sharma', recipient: 'maya_travels', text: 'Thank you! The weather was perfect.', createdAt: new Date(Date.now() - 8 * 60 * 1000).toISOString() },
    { id: 'message-3', sender: 'alex.codes', recipient: 'riya.sharma', text: 'Are you joining the coding session tonight?', createdAt: new Date(Date.now() - 20 * 60 * 1000).toISOString() },
  ],
  };
};

async function loadState() {
  try {
    const state = JSON.parse(await readFile(STORE_PATH, 'utf8'));
    let changed = false;
    for (const key of ['users', 'posts', 'likes', 'saves', 'comments', 'messages']) {
      if (!Array.isArray(state[key])) {
        state[key] = [];
        changed = true;
      }
    }

    if (state.users.length < 100) {
      const usernames = new Set(state.users.map((user) => user.username));
      for (const user of seedUsers()) {
        if (state.users.length >= 100) break;
        if (!usernames.has(user.username)) {
          state.users.push(user);
          usernames.add(user.username);
          changed = true;
        }
      }
    }

    if (state.posts.length < 1000) {
      const postIds = new Set(state.posts.map((post) => post.id));
      for (const post of seedPosts(state.users)) {
        if (state.posts.length >= 1000) break;
        if (!postIds.has(post.id)) {
          state.posts.push(post);
          postIds.add(post.id);
          changed = true;
        }
      }
    }

    if (changed) await writeState(state);
    return state;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    if (!initialization) {
      initialization = (async () => {
        const state = initialState();
        await writeState(state);
        return state;
      })();
    }
    return initialization;
  }
}

async function writeState(state) {
  await mkdir(path.dirname(STORE_PATH), { recursive: true });
  const tempPath = `${STORE_PATH}.${process.pid}.tmp`;
  await writeFile(tempPath, JSON.stringify(state, null, 2), 'utf8');
  await rename(tempPath, STORE_PATH);
}

export async function getDemoState() {
  await writeQueue;
  return loadState();
}

export function updateDemoState(update) {
  const operation = writeQueue.then(async () => {
    const state = await loadState();
    const result = await update(state);
    await writeState(state);
    return result;
  });
  writeQueue = operation.catch(() => {});
  return operation;
}

