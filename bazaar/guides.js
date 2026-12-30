// 在这里维护角色、头像路径和攻略。版本数字用于自动排序。
window.GUIDE_ARCHIVE = {
  characters: [
    { id: "chef", name: "朱尔斯", letter: "厨", color: "#49324d", ink: "#ffe8ce", portrait: "./assets/chef.jpg" },
    { id: "stelle", name: "史黛拉", letter: "史", color: "#174b52", ink: "#ebfffb", portrait: "./data/S21.0/Stelle.png" },
    { id: "hunter", name: "卡诺克", letter: "猎", color: "#1c333a", ink: "#e0ece5", portrait: "./data/S21.0/Karnok.png" }
  ].filter(c=>c.id!=="chef"),
  guides: [
    { id: "stelle-s21", character: "stelle", season: "S21.0", version: 1,
      title: "史黛拉 · 查看攻略", description: "史黛拉 S21.0 攻略",
      url: "./data/S21.0/Stelle.html" },
    { id: "karnok-s21", character: "hunter", season: "S21.0", version: 1,
      title: "卡诺克 · 查看攻略", description: "卡诺克 S21.0 攻略",
      url: "./data/S21.0/Karnok.html" }
  ]
};





