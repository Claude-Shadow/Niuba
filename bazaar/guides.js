// 在这里维护角色、头像路径和攻略。版本数字用于自动排序。
window.GUIDE_ARCHIVE = {
  characters: [
    { id: "chef", name: "厨师", letter: "厨", color: "#49324d", ink: "#ffe8ce", portrait: "./assets/chef.jpg" },
    { id: "stelle", name: "史黛拉", letter: "史", color: "#174b52", ink: "#ebfffb", portrait: "./assets/stelle.jpg" },
    { id: "hunter", name: "猎人", letter: "猎", color: "#1c333a", ink: "#e0ece5", portrait: "./assets/hunter.jpg" }
  ],
  guides: [
    ...[10].map(version => ({
      id: "chef-v" + version, character: "chef", season: "S21.0", version,
      title: "厨师 · 体系速查", description: "体系路线、阵容与研究附录",
      url: "./guides/S21/S21.0/Jules_S21_v" + version + ".html"
    })),
    { id: "stelle-s21", character: "stelle", season: "S21.0", version: 1,
      title: "史黛拉 · 从开局到十胜", description: "史黛拉 S21.0 攻略",
      url: "./data/S21/Stelle.html" }
  ]
};





