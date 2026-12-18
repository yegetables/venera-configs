/**
 * 栗子漫画 (lizimh / com.rexvcs.vip) Venera 漫画源
 * 接口来源：APK 1.1.7 反编译 + 配置下发 (cfg_general.img_generator)
 *
 * 模式：
 *  - 游客模式（默认）：无需登录，章节图片通过章节封面目录在公开 CDN 探测，画质与原图一致。
 *  - 登录模式：使用 App 账号（QQ 邮箱 + 密码）登录后走 /app/api/chapter/v3/ 官方章节接口。
 */

class LiziMangaSource extends ComicSource {
  name = "栗子漫画";
  key = "lizi_manga";
  version = "1.0.0";
  minAppVersion = "1.6.0";
  url = "";

  apiBase = "https://mh.lizimh.net";
  fallbackApiBase = "http://cdn.xn--49sp21ev1t.com";

  mediaBase = "https://media.imgo.buzz";
  r2Base = "https://t2.yuhao.asia";
  cfBase = "https://pic.lizimh.net";
  line2Base = "http://img.xn--49sp21ev1t.com";

  headers = {
    "User-Agent": "okhttp/4.12.0",
    "Accept": "application/json",
  };

  chapterCache = {};

  init() {}

  // ---------------- 账号 ----------------
  account = {
    login: async (account, pwd) => {
      let res = await Network.post(
        `${this.apiBase}/app/api/user/login`,
        {
          "User-Agent": "okhttp/4.12.0",
          "Content-Type": "application/json",
        },
        JSON.stringify({ email: account, pwd: pwd }),
      );
      let json = null;
      try {
        json = JSON.parse(res.body);
      } catch (e) {
        throw `登录失败: ${res.status}`;
      }
      if (!json || json.code !== 201) {
        throw `登录失败: ${(json && json.msg) || res.status}`;
      }
      let data = json.data || {};
      let token = data.token || data.access_token || data.Token || data.Authorization;
      if (!token) {
        throw "登录成功但未返回 token";
      }
      this.saveData("token", token);
      return "ok";
    },
    logout: () => {
      this.deleteData("token");
    },
    registerWebsite: null,
  };

  // ---------------- 设置 ----------------
  settings = {
    mode: {
      title: "章节加载模式",
      type: "select",
      options: [
        { value: "guest", text: "游客模式（免登录，CDN 探测原图）" },
        { value: "login", text: "登录模式（使用 App 账号，官方章节接口）" },
      ],
      default: "guest",
    },
  };

  // ---------------- 工具 ----------------
  async api(path) {
    let url = `${this.apiBase}/${path}`;
    let res = await Network.get(url, this.headers);
    if (res.status !== 200 && this.fallbackApiBase) {
      let res2 = await Network.get(`${this.fallbackApiBase}/${path}`, this.headers);
      if (res2.status === 200) {
        res = res2;
      }
    }
    if (res.status !== 200) {
      throw `请求失败: ${res.status}`;
    }
    let json = JSON.parse(res.body);
    if (json.code !== 201 && json.code !== 200) {
      throw `接口错误: ${json.msg || json.code}`;
    }
    return json.data;
  }

  imgUrl(path) {
    if (!path) return "";
    let u = String(path);
    if (u.indexOf("http://") === 0 || u.indexOf("https://") === 0) {
      return u;
    }
    if (u.indexOf("$jp$cf") === 0) {
      return this.cfBase + "/" + u.replace(/^\$jp\$cf\/?/, "");
    }
    if (u.indexOf("$jp$") === 0) {
      return this.r2Base + "/" + u.replace(/^\$jp\$\/?/, "");
    }
    return this.mediaBase + (u.charAt(0) === "/" ? u : "/" + u);
  }

  parseComic(item) {
    let tags = [];
    if (item.tags) {
      tags = String(item.tags)
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter((s) => s);
    }
    return new Comic({
      id: String(item.id),
      title: item.name || "",
      subTitle: item.author || "",
      cover: this.imgUrl(item.picY || item.picX || ""),
      tags: tags,
      description: item.content || "",
    });
  }

  // ---------------- 探索 ----------------
  explore = [
    {
      title: "栗子漫画",
      type: "multiPartPage",
      load: async (page) => {
        let data = await this.api("app/api/home/data");
        let parts = [];
        let sections = data.home_content_list || [];
        for (let s of sections) {
          let comics = (s.comic_list || []).map((c) => this.parseComic(c));
          if (comics.length > 0) {
            let title = s.title || "推荐";
            parts.push({ title: title, comics: comics });
          }
        }
        return parts;
      },
    },
  ];

  // ---------------- 分类 ----------------
  category = {
    title: "栗子漫画",
    parts: [
      {
        name: "分类",
        type: "fixed",
        itemType: "category",
        categories: ["国漫", "日漫", "韩漫", "美漫", "精选推荐"],
        categoryParams: ["1", "2", "3", "4", "5"],
      },
      {
        name: "题材",
        type: "fixed",
        itemType: "category",
        categories: [
          "全部",
          "热血", "格斗", "武侠", "魔幻", "魔法", "冒险", "爱情", "搞笑", "校园",
          "科幻", "后宫", "励志", "职场", "美食", "社会", "黑道", "战争", "历史",
          "悬疑", "竞技", "体育", "恐怖", "推理", "生活", "伪娘", "治愈", "神鬼",
          "四格", "百合", "耽美", "舞蹈", "侦探", "宅男", "音乐", "萌系", "古风",
          "恋爱", "都市", "穿越", "游戏", "其他", "日常", "腹黑", "仙侠", "修仙",
          "纯爱", "唯美", "青春", "彩虹", "权谋", "宅斗", "装逼", "浪漫", "偶像",
          "大女主", "复仇", "虐心", "灵异", "逆袭", "妖怪", "架空", "动作", "宫斗",
          "脑洞", "战斗", "怪物", "系统", "智斗", "机甲", "高甜", "异能", "末日",
          "奇幻", "正能量", "宫廷", "亲情",
        ],
        categoryParams: [
          "",
          "热血", "格斗", "武侠", "魔幻", "魔法", "冒险", "爱情", "搞笑", "校园",
          "科幻", "后宫", "励志", "职场", "美食", "社会", "黑道", "战争", "历史",
          "悬疑", "竞技", "体育", "恐怖", "推理", "生活", "伪娘", "治愈", "神鬼",
          "四格", "百合", "耽美", "舞蹈", "侦探", "宅男", "音乐", "萌系", "古风",
          "恋爱", "都市", "穿越", "游戏", "其他", "日常", "腹黑", "仙侠", "修仙",
          "纯爱", "唯美", "青春", "彩虹", "权谋", "宅斗", "装逼", "浪漫", "偶像",
          "大女主", "复仇", "虐心", "灵异", "逆袭", "妖怪", "架空", "动作", "宫斗",
          "脑洞", "战斗", "怪物", "系统", "智斗", "机甲", "高甜", "异能", "末日",
          "奇幻", "正能量", "宫廷", "亲情",
        ],
      },
    ],
    enableRankingPage: true,
  };

  categoryComics = {
    load: async (category, param, options, page) => {
      let cls = options && options[0] && options[0] !== "all" ? options[0] : "";
      let query = `app/api/category/list?page=${page}`;
      if (param && /^\d+$/.test(param)) {
        query += `&class=${param}`;
      } else {
        if (param) query += `&tag=${encodeURIComponent(param)}`;
        if (cls) query += `&class=${cls}`;
      }
      let data = await this.api(query);
      let list = data.category_list || [];
      return {
        comics: list.map((c) => this.parseComic(c)),
        maxPage: list.length >= 15 ? page + 1 : page,
      };
    },
    optionList: [
      {
        label: "分区",
        options: [
          "all-全部",
          "1-国漫",
          "2-日漫",
          "3-韩漫",
          "4-美漫",
          "5-精选推荐",
        ],
        showWhen: null,
        notShowWhen: null,
      },
    ],
    ranking: {
      options: ["日漫-日漫", "国漫-国漫", "韩漫-韩漫"],
      load: async (option, page) => {
        let data = await this.api("app/api/rank/list");
        let ranks = data.rank_list || [];
        let rank = ranks.find((r) => r.name === option) || ranks[0];
        let list = (rank && rank.comic_list) || [];
        return {
          comics: list.map((c) => this.parseComic(c)),
          maxPage: 1,
        };
      },
    },
  };

  // ---------------- 搜索 ----------------
  search = {
    load: async (keyword, options, page) => {
      let data = await this.api(`app/api/search/full?q=${encodeURIComponent(keyword)}`);
      let list = data.search_full || [];
      return {
        comics: list.map((c) => this.parseComic(c)),
        maxPage: 1,
      };
    },
    optionList: [],
  };

  // ---------------- 详情 ----------------
  comic = {
    loadInfo: async (id) => {
      let d = await this.api(`app/api/v2/detail/${id}`);
      let tags = {};
      if (d.tags) {
        tags["标签"] = String(d.tags)
          .split(/[,，]/)
          .map((s) => s.trim())
          .filter((s) => s);
      }
      if (d.author) tags["作者"] = [d.author];
      if (d.isend === 1) tags["状态"] = ["已完结"];

      let chapters = {};
      let cache = {};
      for (let c of d.chapters || []) {
        let name = c.name || `第${c.id}话`;
        if (c.type === 3) name = "📚 " + name;
        chapters[String(c.id)] = name;
        cache[String(c.id)] = c.cover || "";
      }
      this.chapterCache[String(id)] = cache;
      try {
        this.saveData("chapters_" + id, cache);
      } catch (e) {}

      let recommend = (d.more_comics || []).map((c) => this.parseComic(c));

      return new ComicDetails({
        title: d.name || "",
        subtitle: d.author || "",
        cover: this.imgUrl(d.picY || d.picX || ""),
        description: d.content || "",
        tags: tags,
        chapters: chapters,
        isFavorite: null,
        recommend: recommend,
        uploader: d.author || "",
        url: `https://mh.lizimh.net/`,
      });
    },

    loadEp: async (comicId, epId) => {
      let mode = "guest";
      try {
        mode = this.loadSetting("mode") || "guest";
      } catch (e) {}

      let token = this.loadData("token");

      if (mode === "login" && token) {
        try {
          let res = await Network.get(
            `${this.apiBase}/app/api/chapter/v3/${epId}`,
            {
              "User-Agent": "okhttp/4.12.0",
              "Accept": "application/json",
              Authorization: token,
            },
          );
          let json = JSON.parse(res.body);
          if (json && json.code === 201 && json.data && json.data.pics) {
            return { images: json.data.pics.map((p) => this.imgUrl(p)) };
          }
        } catch (e) {}
      }

      // 游客模式：通过章节封面目录在 CDN 探测图片
      let cover = await this.getChapterCover(comicId, epId);
      if (!cover) {
        throw "找不到章节封面信息";
      }
      if (String(cover).indexOf("$jp$") === 0) {
        throw "该章节使用加密线路（$jp$），游客模式无法直接读取，请在设置中切换为登录模式并登录 App 账号";
      }
      let images = await this.discoverPages(cover);
      if (images.length === 0) {
        throw "章节图片加载失败";
      }
      return { images: images };
    },
  };

  async getChapterCover(comicId, epId) {
    let cid = String(comicId);
    let eid = String(epId);
    let cache = this.chapterCache[cid];
    if (!cache) {
      try {
        cache = this.loadData("chapters_" + cid);
      } catch (e) {}
    }
    if (!cache || !cache[eid]) {
      let d = await this.api(`app/api/v2/detail/${cid}`);
      cache = {};
      for (let c of d.chapters || []) {
        cache[String(c.id)] = c.cover || "";
      }
      this.chapterCache[cid] = cache;
    }
    return cache[eid];
  }

  async discoverPages(cover) {
    // cover 形如 /3/22613/656200/19.jpg 或 $jp$/3/22613/925424/684/116.jpg
    let path = String(cover);
    let base;
    if (path.indexOf("$jp$cf") === 0) {
      base = this.cfBase;
      path = path.replace(/^\$jp\$cf\/?/, "/");
    } else if (path.indexOf("$jp$") === 0) {
      base = this.r2Base;
      path = path.replace(/^\$jp\$\/?/, "/");
    } else {
      base = this.mediaBase;
      if (path.charAt(0) !== "/") path = "/" + path;
    }
    let idx = path.lastIndexOf("/");
    if (idx < 0) return [];
    let dir = path.substring(0, idx);
    let ext = "jpg";
    let m = path.match(/\.([a-zA-Z0-9]+)$/);
    if (m) ext = m[1];

    let maxPages = 500;
    let results = [];
    let miss = 0;
    let batchSize = 12;

    for (let start = 1; start <= maxPages && miss < 3; start += batchSize) {
      let nums = [];
      for (let n = start; n < start + batchSize && n <= maxPages; n++) {
        nums.push(n);
      }
      let batch = await Promise.all(
        nums.map(async (n) => {
          let exts = ext === "jpg" ? ["jpg", "webp"] : [ext, "jpg", "webp"];
          for (let i = 0; i < exts.length; i++) {
            let url = `${base}${dir}/${n}.${exts[i]}`;
            let ok = await this.headOk(url);
            if (ok) return url;
          }
          return null;
        }),
      );
      for (let i = 0; i < batch.length; i++) {
        if (batch[i]) {
          results.push(batch[i]);
          miss = 0;
        } else {
          miss++;
        }
      }
    }
    return results;
  }

  async headOk(url) {
    try {
      let res = await Network.sendRequest("HEAD", url, {
        "User-Agent": "okhttp/4.12.0",
      });
      if (res && res.status === 200) return true;
      if (res && res.status === 404) return false;
    } catch (e) {}
    try {
      let res2 = await Network.sendRequest("GET", url, {
        "User-Agent": "okhttp/4.12.0",
        Range: "bytes=0-1",
      });
      return res2 && (res2.status === 200 || res2.status === 206);
    } catch (e) {
      return false;
    }
  }
}
