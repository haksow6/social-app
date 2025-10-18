const fs = require('fs');
const readline = require('readline');

const usersFile = './data/users.json';
const postsFile = './data/posts.json';

let users = fs.existsSync(usersFile) ? JSON.parse(fs.readFileSync(usersFile)) : [];
let posts = fs.existsSync(postsFile) ? JSON.parse(fs.readFileSync(postsFile)) : [];

let currentUser = null;

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function saveData() {
  fs.writeFileSync(usersFile, JSON.stringify(users,null,2));
  fs.writeFileSync(postsFile, JSON.stringify(posts,null,2));
}

function ask(question) {
  return new Promise(resolve => rl.question(question, resolve));
}

async function register() {
  let username = await ask('Username (harus ada angka): ');
  if(!/\d/.test(username)){ console.log('Username harus ada angka'); return; }
  if(users.find(u=>u.username===username)){ console.log('Username sudah ada'); return; }
  let password = await ask('Password (min 8 karakter): ');
  if(password.length<8){ console.log('Password terlalu pendek'); return; }
  let displayName = await ask('Display Name: ');
  let user = { username, password, displayName };
  users.push(user);
  saveData();
  console.log('Register sukses! Silahkan login.');
}

async function login() {
  let username = await ask('Username: ');
  let password = await ask('Password: ');
  let user = users.find(u=>u.username===username && u.password===password);
  if(!user){ console.log('Login gagal'); return; }
  currentUser = user;
  console.log(`Login sukses! Selamat datang ${user.displayName}`);
  mainMenu();
}

async function createPost() {
  let text = await ask('Tulis sesuatu: ');
  let image = await ask('Path foto: ');
  let post = { id: Date.now(), username: currentUser.username, displayName: currentUser.displayName, text, image, likes:0, dislikes:0, likedUsers:[], dislikedUsers:[], replies:[] };
  posts.push(post);
  saveData();
  console.log('Post berhasil dibuat!');
}

function viewFeed() {
  console.log('\n==== FEED ====');
  posts.forEach(p=>{
    console.log(`ID:${p.id} | ${p.displayName} (${p.username})`);
    console.log(`Teks: ${p.text}`);
    console.log(`Foto: ${p.image}`);
    console.log(`👍 ${p.likes} 👎 ${p.dislikes}`);
    if(p.replies.length>0){
      p.replies.forEach(r=>{
        console.log(`   Reply: ${r.displayName}: ${r.text}`);
      });
    }
    console.log('----------------');
  });
}

async function reactPost() {
  let id = await ask('ID post yang ingin di-like/dislike: ');
  let post = posts.find(p=>p.id==id);
  if(!post){ console.log('Post tidak ditemukan'); return; }
  let type = await ask('like/dislike: ');
  if(type==='like'){
    if(post.likedUsers.includes(currentUser.username)){ console.log('Sudah like'); return; }
    post.likes++; post.likedUsers.push(currentUser.username);
    post.dislikedUsers = post.dislikedUsers.filter(u=>u!==currentUser.username);
  } else if(type==='dislike'){
    if(post.dislikedUsers.includes(currentUser.username)){ console.log('Sudah dislike'); return; }
    post.dislikes++; post.dislikedUsers.push(currentUser.username);
    post.likedUsers = post.likedUsers.filter(u=>u!==currentUser.username);
  }
  saveData();
  console.log('React berhasil!');
}

async function replyPost() {
  let id = await ask('ID post yang ingin dibalas: ');
  let post = posts.find(p=>p.id==id);
  if(!post){ console.log('Post tidak ditemukan'); return; }
  let text = await ask('Tulis balasan: ');
  post.replies.push({ username: currentUser.username, displayName: currentUser.displayName, text });
  saveData();
  console.log('Reply berhasil!');
}

async function mainMenu() {
  while(true){
    console.log('\nMenu: 1) Lihat Feed 2) Create Post 3) Like/Dislike 4) Reply 5) Logout');
    let choice = await ask('Pilih menu: ');
    if(choice==='1') viewFeed();
    else if(choice==='2') await createPost();
    else if(choice==='3') await reactPost();
    else if(choice==='4') await replyPost();
    else if(choice==='5'){ currentUser=null; start(); break; }
    else console.log('Pilihan salah');
  }
}

async function start() {
  while(true){
    console.log('\n1) Register 2) Login 3) Keluar');
    let choice = await ask('Pilih menu: ');
    if(choice==='1') await register();
    else if(choice==='2') await login();
    else if(choice==='3'){ console.log('Keluar'); rl.close(); break; }
    else console.log('Pilihan salah');
  }
}

start();
