// --- CONTACTS AND STATE ---
const contacts = [
  {
    name: "Dad",
    photo: "https://randomuser.me/api/portraits/men/36.jpg",
    lastSeen: "12:03 today",
    avatar: "👨‍🦱",
    status: "online",
  },
  {
    name: "Mom",
    photo: "https://randomuser.me/api/portraits/women/45.jpg",
    lastSeen: "09:44 today",
    avatar: "👩‍🦰",
    status: "online",
  },
  {
    name: "Brother",
    photo: "https://randomuser.me/api/portraits/men/77.jpg",
    lastSeen: "23:11 yesterday",
    avatar: "🧑",
    status: "online",
  }
];

const personalities = {
  "Dad": [
    { keys: ["exam", "study", "marks", "assignment"], replies: ["Good, keep studying.", "Stay disciplined and study regularly."] },
    { keys: ["hungry", "food", "eat"], replies: ["Eat, but in moderation. Focus is most important."] },
    { keys: ["job", "career", "work"], replies: ["Your career is important. Make me proud!"] },
    { keys: [], replies: ["Stay focused. Success is not easy, but you can do it!"] }
  ],
  "Mom": [
    { keys: ["eat", "hungry", "food"], replies: ["Yes I ate. Did you have lunch?", "I'll cook something for you soon."] },
    { keys: ["health", "sick"], replies: ["Take care of yourself, beta! Don't forget your medicines."] },
    { keys: ["exam", "study"], replies: ["All the best for your studies! Don't skip meals."] },
    { keys: [], replies: ["How are you, beta? Take care and don't forget to eat!"] }
  ],
  "Brother": [
    { keys: ["game", "play"], replies: ["Let’s play! I'll beat you easily 😎", "Challenge accepted!"] },
    { keys: ["exam", "study"], replies: ["Borrrring! Let's play PUBG first and study later 😅"] },
    { keys: ["hungry", "food"], replies: ["Same! Let's raid the fridge 😂"] },
    { keys: [], replies: ["Sup, nerd? 😂"] }
  ]
};
const statusIcons = { online: "🟢", away: "🟡", offline: "🔴" };

const LOCAL_STORAGE_PREFIX = 'familyMessenger-';
const DARK_MODE_KEY = 'familyMessenger-darkmode';
const BACKGROUND_KEY = 'familyMessenger-background';

// GLOBAL STATE
let currentContact = contacts[0].name;
let chats = {};
let unreadCounts = {}; // { contact: number }
let typingTimeout = null;
let statusTimers = {};
contacts.forEach(c => { chats[c.name] = []; unreadCounts[c.name]=0; });

// --- DOM ---
const contactList = document.querySelector('.contact-list');
const chatContactName = document.getElementById('chatContactName');
const chatContactStatus = document.getElementById('chatContactStatus');
const chatProfilePhoto = document.getElementById('chatProfilePhoto');
const chatLastSeen = document.getElementById('chatLastSeen');
const messagesContainer = document.getElementById('messages');
const chatInput = document.getElementById('chatInput');
const sendBtn = document.getElementById('sendBtn');
const darkModeBtn = document.getElementById('darkModeToggle');
const callBtn = document.getElementById('callBtn');
const deleteChatBtn = document.getElementById('deleteChatBtn');
const resetAllBtn = document.getElementById('resetAllBtn');
const bgUploadBtn = document.getElementById('bgUploadBtn');
const bgUpload = document.getElementById('bgUpload');
const emojiBtn = document.getElementById('emojiBtn');
const emojiPicker = document.getElementById('emojiPicker');
const contactSearch = document.getElementById('contactSearch');
const voiceBtn = document.getElementById('voiceBtn');

// --- UTILS ---
function getCurrentTime() {
  const date = new Date();
  let h = date.getHours();
  let m = date.getMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h%12; if(h==0) h=12;
  return `${h}:${m.toString().padStart(2,'0')} ${ampm}`;
}
function saveChats() { contacts.forEach(c=>localStorage.setItem(LOCAL_STORAGE_PREFIX+c.name, JSON.stringify(chats[c.name])));}
function loadChats() {
  contacts.forEach(c=>{
    let ms = localStorage.getItem(LOCAL_STORAGE_PREFIX+c.name);
    chats[c.name]=ms?JSON.parse(ms):[];
  });
}
function saveBackground(bg) { localStorage.setItem(BACKGROUND_KEY, bg);}
function getBackground() { return localStorage.getItem(BACKGROUND_KEY);}
function scrollToBottom() {
  setTimeout(() => { messagesContainer.scrollTop = messagesContainer.scrollHeight; }, 50);
}
// --- RENDERERS ---
function renderContacts(filter='') {
  contactList.innerHTML = '';
  contacts.forEach(contact=>{
    if (filter && !contact.name.toLowerCase().includes(filter)) return;
    let unread = unreadCounts[contact.name] || 0;
    let status = statusIcons[contact.status] + " " + (contact.status.charAt(0).toUpperCase() + contact.status.slice(1));
    contactList.innerHTML += `
    <li class="contact-item${contact.name===currentContact?' active':''}" data-contact="${contact.name}">
      <img class="contact-avatar-img" src="${contact.photo}" alt="${contact.name}" />
      <div class="contact-info">
        <span class="contact-name">${contact.name}
          <span class="contact-status">${status}</span>
          ${unread?`<span class="unread-badge">${unread}</span>`:''}
        </span>
        <span class="contact-lastseen">Last seen: ${contact.lastSeen}</span>
      </div>
    </li>`;
  });
  // Re-attach events:
  document.querySelectorAll('.contact-item').forEach(item=>{
    item.onclick= ()=>switchContact(item.dataset.contact);
  });
}
function renderMessages(contactName) {
  messagesContainer.innerHTML = '';
  (chats[contactName]||[]).forEach((msg,i) => {
    appendMessage(msg.text, msg.type, msg.time, false, i);
  });
  scrollToBottom();
}
function updateHeader(contact){
  chatContactName.textContent = contact.name;
  chatProfilePhoto.src = contact.photo;
  chatLastSeen.textContent = "Last seen: " + contact.lastSeen;
  chatContactStatus.textContent = statusIcons[contact.status] + " " + (contact.status.charAt(0).toUpperCase()+contact.status.slice(1));
  if(getBackground())
    document.querySelector('.chat-area').style.backgroundImage = `url('${getBackground()}')`;
  else
    document.querySelector('.chat-area').style.backgroundImage = '';
}
// --- CHAT OPERATIONS ---
function switchContact(name){
  currentContact=name;
  unreadCounts[name]=0;
  renderContacts(contactSearch.value.toLowerCase());
  updateHeader(contacts.find(c=>c.name===name));
  renderMessages(name);
}
function appendMessage(text, type, time, animate=true, idx=null){
  const bubble = document.createElement('div');
  bubble.className = `chat-bubble ${type}`;
  bubble.innerHTML = `<span>${text}</span><span class="timestamp">${time}</span>`;
  if(idx!==null) bubble.setAttribute('data-msg-idx', idx);
  if(!animate) {bubble.style.opacity="1";bubble.style.transform="translateY(0)";bubble.style.animation="none";}
  messagesContainer.appendChild(bubble);
  scrollToBottom();
}
function sendMessage(text=null, skipAI=false){
  let val = text!==null ? text.trim() : chatInput.value.trim();
  if(!val) return;
  chats[currentContact].push({ text: val, type: 'sent', time: getCurrentTime() });
  saveChats();
  appendMessage(val, 'sent', getCurrentTime(), true);
  chatInput.value = '';
  scrollToBottom();
  if(!skipAI) showTypingAndReply(currentContact, val);
}
function showTypingAndReply(contactName, userMsg){
  // Typing animation
  const typingEl = document.createElement('div');
  typingEl.className = 'typing-indicator';
  typingEl.textContent = contacts.find(c=>c.name===contactName).name + " is typing...";
  messagesContainer.appendChild(typingEl);
  scrollToBottom();
  setTimeout(()=>{
    typingEl.remove();
    // "Smart" AI logic
    let reply = null, pers = personalities[contactName];
    userMsg = userMsg.toLowerCase();
    for(let r of pers){
      if(r.keys.some(k=>k&&userMsg.includes(k))){
        let arr = r.replies;
        reply=arr[Math.floor(Math.random()*arr.length)];
        break;
      }
    }
    if(!reply){ // default
      let defs = pers[pers.length-1].replies;
      reply = defs[Math.floor(Math.random()*defs.length)];
    }
    chats[contactName].push({ text: reply, type: 'received', time: getCurrentTime() });
    saveChats();
    appendMessage(reply, 'received', getCurrentTime(), true);
    scrollToBottom();
  }, 1000);
  // Unread logic for other contacts:
  setTimeout(()=>{ // simulate incoming message for other contacts
    contacts.forEach(c=>{
      if(c.name!==currentContact){
        if(Math.random()>.7){ // ~30% chance of "incoming" message
          chats[c.name].push({text: "Hey! "+c.avatar, type: 'received', time: getCurrentTime()});
          unreadCounts[c.name]=(unreadCounts[c.name]||0)+1;
          saveChats(); renderContacts(contactSearch.value.toLowerCase());
        }
      }
    });
  }, 12000); // fake interval for demo
}
// --- ONLINE STATUS RANDOM ---
function randomizeStatus(){
  contacts.forEach(c=>{
    c.status = ["online","away","offline"][Math.floor(Math.random()*3)];
  });
  renderContacts(contactSearch.value.toLowerCase());
  updateHeader(contacts.find(c=>c.name===currentContact));
}
setInterval(randomizeStatus, 7000);

// --- EMOJI PICKER ---
emojiBtn.onclick = ()=> emojiPicker.style.display = emojiPicker.style.display==='block' ? 'none':'block';
emojiPicker.addEventListener('click', e=>{
  if(e.target.tagName==='SPAN'){
    chatInput.value += e.target.textContent;
    chatInput.focus();
    emojiPicker.style.display='none';
  }
});
document.body.addEventListener('click',e=>{
  if(!emojiPicker.contains(e.target)&&e.target!==emojiBtn) emojiPicker.style.display='none';
});

// --- VOICE INPUT ---
if ('webkitSpeechRecognition' in window) {
  let recognition = new webkitSpeechRecognition();
  recognition.lang = "en-US";
  voiceBtn.onclick = () => recognition.start();
  recognition.onresult = (e) => { chatInput.value += e.results[0][0].transcript; };
}

// --- DARK MODE ---
function setDarkMode(enabled){
  if(enabled)document.body.classList.add('dark');
  else document.body.classList.remove('dark');
  localStorage.setItem(DARK_MODE_KEY, enabled?'1':'0');
}
function loadInitialDarkMode(){
  const saved = localStorage.getItem(DARK_MODE_KEY);
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  setDarkMode(saved==='1'||(saved===null&&prefersDark));
}
darkModeBtn.onclick = ()=> {
  const isDark=document.body.classList.toggle('dark');
  localStorage.setItem(DARK_MODE_KEY,isDark?'1':'0');
};
// --- BACKGROUND ---
bgUploadBtn.onclick = ()=>bgUpload.click();
bgUpload.addEventListener('change', function(e){
  const file = e.target.files[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  document.querySelector('.chat-area').style.backgroundImage = `url('${url}')`;
  saveBackground(url);
});

// --- DELETE CHAT / RESET ---
deleteChatBtn.onclick = ()=>{
  if(confirm(`Delete all messages with ${currentContact}? This cannot be undone.`)){
    chats[currentContact]=[];
    unreadCounts[currentContact]=0;
    saveChats();
    renderContacts(contactSearch.value.toLowerCase());
    renderMessages(currentContact);
  }
};
resetAllBtn.onclick = ()=>{
  if(confirm("Reset all chats? This will delete all messages for all contacts.")){
    contacts.forEach(c=>{chats[c.name]=[];unreadCounts[c.name]=0;});
    saveChats();
    renderContacts(contactSearch.value.toLowerCase());
    renderMessages(currentContact);
  }
};

// --- CALL BUTTON ---
callBtn.onclick=()=>alert("Calling "+currentContact+"...");

// --- SEND MESSAGE (Button/Enter) ---
sendBtn.onclick=()=>sendMessage();
chatInput.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendMessage();}
});

// --- DELETE MESSAGE ON DOUBLE CLICK ---
messagesContainer.addEventListener('dblclick', function(e) {
  const bubble = e.target.closest('.chat-bubble');
  if (bubble) {
    let idx = Array.from(messagesContainer.children).indexOf(bubble);
    chats[currentContact].splice(idx, 1);
    saveChats();
    renderMessages(currentContact);
  }
});

// --- CONTACT SEARCH ---
contactSearch.oninput = function(){
  renderContacts(contactSearch.value.toLowerCase());
};

// --- INIT ---
function init() {
  loadInitialDarkMode();
  loadChats();
  if(getBackground())document.querySelector('.chat-area').style.backgroundImage = `url('${getBackground()}')`;
  renderContacts();
  updateHeader(contacts.find(c=>c.name===currentContact));
  renderMessages(currentContact);
}
init();