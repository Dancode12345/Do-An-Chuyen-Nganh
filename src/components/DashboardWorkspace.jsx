import { useState, useEffect } from "react";
import {
  LogOut,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  RefreshCw,
  CalendarDays,
  MapPin,
  Users,
  Shield,
  Target,
  ClipboardCheck,
  Clock3,
  Newspaper,
  History,
  Trophy,
  FileText,
  Check,
  Radio,
  Flag,
  CalendarPlus,
  UserCheck,
  LayoutGrid,
  Crown,
  ChartNoAxesCombined,
  CircleCheck,
  ArrowUpRight,
  Eye,
} from "lucide-react";
import { useAuth, authRequest } from "../context/AuthContext";
import { dashboardProgress, dashboardTasks, activityLabel } from "../utils/dashboard";
import { homeKickoffLabel, homeDateLabel } from "../utils/home";
import { statusText } from "../utils/navigation";
import { safeMediaUrl } from "../utils/professional";
import ExportButton from "./ExportButton";
import "./dashboard-v3.css";

function IconBox({ icon: Icon, color = 0 }) {
  return (
    <span className={"sq s" + color}>
      <Icon size={19} />
    </span>
  );
}
function Head({ children, more, action }) {
  return (
    <div className="dh">
      <h3>{children}</h3>
      {more && (
        <button onClick={action}>
          {more}
          <ArrowRight size={15} />
        </button>
      )}
    </div>
  );
}
function time(value) {
  const { date, time } = homeKickoffLabel({ kickoff: value });
  return time === "—" ? date : time + ", " + date;
}
function score(m) {
  const text = (m.homeScore ?? "–") + " : " + (m.awayScore ?? "–");
  return m.homePenalties != null && m.awayPenalties != null
    ? text + " (luân lưu " + m.homePenalties + " : " + m.awayPenalties + ")"
    : text;
}

function Spotlight({ t, tournaments, onSelect, go, d, capacity, used, progress }) {
  const end = d.status === "completed",
    registration = ["draft", "registration"].includes(d.status);
  const final = d.results?.find((m) => m.stage === "knockout" && m.round === "Chung kết");
  const dates = [t.startsOn, t.endsOn]
    .filter(Boolean)
    .map((v) => homeDateLabel(v.slice(0, 10)))
    .join(" – ");
  const photo = safeMediaUrl(d.championLogo);
  return (
    <div className="paper spotlight">
      <div className="selectD">
        <IconBox icon={Trophy} />
        <label className="pickD">
          <small>GIẢI ĐANG QUẢN LÝ</small>
          <b>
            {t.name}
            <ChevronDown size={18} />
          </b>
          <select aria-label="Giải đang quản lý" value={t.id} onChange={(e) => onSelect(e.target.value)}>
            {tournaments.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name} — {x.season}
              </option>
            ))}
          </select>
        </label>
        <span className="pub">
          <Eye size={15} />
          {d.isPublished ? "Đã công bố" : "Chưa công bố"}
        </span>
        {d.isDemo && <span className="demo">Minh họa</span>}
      </div>
      <div className={"heroD " + (end ? "cupD" : "")}>
        <div className="ds">
          <span>
            <i />
            {statusText(d.status)}
          </span>
          <u />
          {t.season}
        </div>
        {end ? (
          <>
            {d.championName && (
              <div className="crown">
                <Crown size={21} />
                NHÀ VÔ ĐỊCH
              </div>
            )}
            <h2>
              {photo && d.championName && (
                <img className="champLogo" src={photo} alt="" onError={(e) => (e.target.hidden = true)} />
              )}
              {d.championName || "Tổng kết giải đấu"}
            </h2>
            <div className="metaD">
              {final ? (
                <>
                  Chung kết <u />
                  {final.homeName}
                  <b>{score(final)}</b>
                  {final.awayName}
                </>
              ) : (
                dates || t.venue
              )}
            </div>
          </>
        ) : (
          <>
            <h2>
              {registration
                ? used + " / " + capacity + " đội đã đăng ký"
                : d.nextMatches[0]?.round || "Tiến độ thi đấu"}
            </h2>
            <div className="metaD">
              {dates && (
                <>
                  <CalendarDays size={15} />
                  {dates}
                </>
              )}
              {t.venue && (
                <>
                  <MapPin size={15} />
                  {t.venue}
                </>
              )}
            </div>
            <div className="heroTrack">
              <div style={{ width: progress + "%" }} />
            </div>
            <div className="heroFoot">
              {registration
                ? used >= capacity
                  ? "Đã đủ đội"
                  : "Còn " + (capacity - used) + " suất đăng ký"
                : d.counts.finished + " / " + d.counts.matches + " trận đã kết thúc"}
              <b>{progress}%</b>
            </div>
          </>
        )}
      </div>
      <div className="quickD">
        {[
          [Users, "Đội & cầu thủ", "roster"],
          [CalendarDays, "Lịch & kết quả", "competition"],
          [Newspaper, "Tin tức & điều lệ", "content"],
        ].map(([I, label, key]) => (
          <button key={key} onClick={() => go(key)}>
            <I size={17} />
            {label}
            <ArrowRight size={15} />
          </button>
        ))}
      </div>
    </div>
  );
}

function Registration({ d, go, progress, used, capacity }) {
  const c = d.counts,
    approved = Math.min((c.approved / capacity) * 100, 100),
    total = Math.min((used / capacity) * 100, 100);
  const state = d.isDemo
    ? "Giải minh họa"
    : d.status === "draft"
      ? "Giải đang ở trạng thái nháp"
      : !d.isPublished
        ? "Giải chưa công bố"
        : !d.registrationOnline
          ? "Chưa bật đăng ký trực tuyến"
          : c.matches
            ? "Đã lập lịch thi đấu"
            : used >= capacity
              ? "Đã đủ đội"
              : "Đang nhận đăng ký trực tuyến";
  return (
    <section className="paper">
      <Head more="Xem hồ sơ" action={() => go("roster")}>
        Hồ sơ đăng ký
      </Head>
      <div className="chartD">
        <div
          className="dialD"
          style={{
            background:
              "conic-gradient(#087955 " +
              approved +
              "%,#f4ad42 " +
              approved +
              "% " +
              total +
              "%,#e9f0f2 " +
              total +
              "%)",
          }}
        >
          <div>
            <b>{progress}%</b>
            <small>
              {used} / {capacity} đội
            </small>
          </div>
        </div>
        <div className="legendD">
          {[
            ["Đã duyệt", c.approved],
            ["Chờ duyệt", c.pending],
            ["Còn trống", Math.max(0, capacity - used)],
          ].map(([s, n]) => (
            <div key={s}>
              <i />
              {s}
              <b>{n} đội</b>
            </div>
          ))}
        </div>
      </div>
      <button className="tipD" onClick={() => go("tournaments")}>
        <Radio size={17} />
        {state}
        <ChevronRight size={15} />
      </button>
    </section>
  );
}
function Crest({ name }) {
  return (
    <span aria-hidden="true" className="crest">
      {name
        .split(/\s+/)
        .map((x) => x[0])
        .join("")
        .slice(0, 2)}
    </span>
  );
}
function Games({ d, go }) {
  const end = d.status === "completed",
    rows = end ? d.results || [] : d.nextMatches;
  const title = end
    ? rows.length && rows.every((m) => m.stage === "knockout")
      ? "Kết quả loại trực tiếp"
      : "Kết quả gần nhất"
    : "Đang đá & sắp tới";
  return (
    <section className="paper">
      <Head more={end ? "Tất cả trận" : "Xem lịch"} action={() => go("competition")}>
        {title}
      </Head>
      {!rows.length && (
        <div className="emptyD">
          <IconBox icon={CalendarPlus} />
          {end ? "Chưa có kết quả." : "Chưa có trận đang diễn ra hoặc sắp tới."}
        </div>
      )}
      {rows.map((m) => {
        const { date, time } = homeKickoffLabel(m),
          live = m.status === "live",
          final = end && m.stage === "knockout" && m.round === "Chung kết";
        return (
          <button key={m.id} onClick={() => go("competition")} className={"matchD " + (final ? "win" : "")}>
            <div>
              <b>{end ? m.round : time}</b>
              <small>{date}</small>
            </div>
            <b>
              {m.homeName}
              <Crest name={m.homeName} />
            </b>
            <strong className={live || final ? "liveD" : ""}>{end || live ? score(m) : "VS"}</strong>
            <b>
              <Crest name={m.awayName} />
              {m.awayName}
            </b>
            {end ? (
              final ? (
                <Trophy size={18} color="#b48020" />
              ) : (
                <ChevronRight size={15} />
              )
            ) : live ? (
              <span>
                <i />
                Đang đá
              </span>
            ) : (
              <small>{m.venue || m.round}</small>
            )}
          </button>
        );
      })}
    </section>
  );
}
function Progress({ c }) {
  const pct = dashboardProgress(c);
  return (
    <section className="paper">
      <Head>Tiến độ giải đấu</Head>
      <div className="finishD">
        <div
          className="ringD"
          style={{ background: "conic-gradient(#0a815e " + pct + "%,#e9f0f2 " + pct + "%)" }}
        >
          <div>
            {c.matches > 0 && c.matches === c.finished && <Check size={16} />}
            <b>{pct}%</b>
          </div>
        </div>
        <div>
          <b>
            {c.finished} / {c.matches} trận
          </b>
          <small>Đã kết thúc</small>
        </div>
      </div>
      {[
        [c.groupMatches, "Vòng bảng"],
        [c.knockouts, "Loại trực tiếp"],
        [c.matches - c.groupMatches - c.knockouts, "Vòng tròn"],
      ].map(([n, s]) =>
        n > 0 ? (
          <div key={s} className="phase">
            <CircleCheck size={16} />
            {s}
            <b>{n} trận</b>
          </div>
        ) : null,
      )}
    </section>
  );
}
const icons = {
  reports: ClipboardCheck,
  referee: UserCheck,
  news: Newspaper,
  rules: FileText,
  group: LayoutGrid,
  schedule: CalendarPlus,
  live: Radio,
};
function Tasks({ tasks, go }) {
  const [all, setAll] = useState(false);
  return (
    <section className="paper">
      <Head more={tasks.length > 3 && (all ? "Thu gọn" : "Xem thêm")} action={() => setAll(!all)}>
        Việc cần xử lý <em>{tasks.length}</em>
      </Head>
      {!tasks.length && (
        <div className="emptyD">
          <IconBox icon={Check} />
          Không có việc cần xử lý.
        </div>
      )}
      {tasks.slice(0, all ? tasks.length : 3).map((t) => (
        <button key={t.id} className="jobD" onClick={() => go(t.panel)}>
          <IconBox icon={icons[t.id] || Flag} color={t.level === "attention" ? 3 : 1} />
          <div>
            <b>
              {t.title}
              {t.count != null ? " · " + t.count : ""}
            </b>
            <small>{t.detail}</small>
          </div>
          <ChevronRight size={17} />
        </button>
      ))}
    </section>
  );
}
function Activity({ rows }) {
  const [all, setAll] = useState(false);
  return (
    <section className="paper">
      <Head more={rows.length > 3 && (all ? "Thu gọn" : "Xem thêm")} action={() => setAll(!all)}>
        Hoạt động gần đây
      </Head>
      {!rows.length && <div className="emptyD">Chưa có hoạt động trong giải.</div>}
      {rows.slice(0, all ? rows.length : 3).map((a, i) => (
        <div className="jobD" key={a.id}>
          <IconBox icon={History} color={i % 3} />
          <div>
            <b>{activityLabel(a.action)}</b>
            <small>{a.actor || "Hệ thống"}</small>
          </div>
          <small>{time(a.createdAt)}</small>
        </div>
      ))}
    </section>
  );
}
function Summary({ tournaments, userCount, onGo }) {
  const statuses = ["registration", "in_progress", "completed", "draft"].map((key) => ({
    key,
    n: tournaments.filter((t) => t.status === key).length,
  }));
  return (
    <section className="paper systemD">
      <div className="dh">
        <h3>
          <ChartNoAxesCombined size={19} />
          {userCount == null ? "Giải được phân công" : "Tổng quan hệ thống"}
        </h3>
        <ExportButton
          name="giai-dau"
          rows={[
            ["Tên giải", "Mùa giải", "Trạng thái", "Địa điểm"],
            ...tournaments.map((t) => [t.name, t.season, statusText(t.status), t.venue]),
          ]}
        />
      </div>
      <div className="systemRow">
        <button onClick={() => onGo("tournaments")}>
          <IconBox icon={Trophy} />
          <div>
            <strong>{tournaments.length}</strong>
            <small>Giải quản lý</small>
          </div>
        </button>
        {userCount != null && (
          <button onClick={() => onGo("users")}>
            <IconBox icon={Users} color={1} />
            <div>
              <strong>{userCount}</strong>
              <small>Tài khoản</small>
            </div>
          </button>
        )}
        <div className="barD">
          <div>
            <b>Trạng thái giải đấu</b>
            <button onClick={() => onGo("tournaments")}>
              Quản lý giải
              <ArrowRight size={14} />
            </button>
          </div>
          <div className="strip">
            {statuses.map(({ key, n }) => (
              <span key={key} style={{ flex: n, display: n ? "block" : "none" }} />
            ))}
          </div>
          <div className="keyD">
            {statuses.map(({ key, n }) => (
              <span key={key}>
                <i />
                {statusText(key)} <b>{n}</b>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
function Overview({ t, tournaments, onSelect, d, go }) {
  const c = d.counts,
    reg = ["registration", "draft"].includes(d.status),
    end = d.status === "completed",
    tasks = dashboardTasks(d);
  const used = c.approved + c.pending,
    capacity = d.maxTeams || t.maxTeams || 32;
  const progress = reg ? Math.min(100, Math.round((100 * used) / capacity)) : dashboardProgress(c);
  const metrics = [
    [
      Shield,
      "Đội đã duyệt",
      c.approved,
      c.pending ? c.pending + " hồ sơ chờ duyệt" : c.groups ? c.groups + " bảng đấu" : used + " đội đăng ký",
    ],
    [Users, "Cầu thủ", c.players, used + " đội đăng ký"],
    [CalendarDays, "Trận đấu", c.matches, c.matches ? c.finished + " trận đã kết thúc" : "Chưa lập lịch"],
    [
      Target,
      "Bàn thắng",
      c.goals,
      c.finished
        ? (c.goals / c.finished).toLocaleString("vi-VN", { maximumFractionDigits: 2 }) + " bàn / trận"
        : "Chưa có trận kết thúc",
    ],
  ];
  return (
    <>
      <Spotlight {...{ t, tournaments, onSelect, d, go, used, capacity, progress }} />
      <div className="snap">
        <h3>Thống kê giải đấu</h3>
        <span>
          <Clock3 size={14} />
          Cập nhật lúc {time(d.asOf)}
        </span>
      </div>
      <div className="statsD">
        {metrics.map(([I, label, n, detail], i) => (
          <button onClick={() => go(i < 2 ? "roster" : "competition")} key={label} className="paper">
            <div>
              <IconBox icon={I} color={i} />
              {label}
              <ArrowUpRight size={15} />
            </div>
            <strong>{n}</strong>
            <small>{detail}</small>
          </button>
        ))}
      </div>
      <div className="colsD">
        {reg ? <Registration {...{ d, go, progress, used, capacity }} /> : <Games d={d} go={go} />}
        {end ? <Progress c={c} /> : <Tasks tasks={tasks} go={go} />}
        <Activity rows={d.activity} />
        <section className="paper">
          <Head more="Quản lý" action={() => go("content")}>
            Nội dung & hồ sơ
          </Head>
          <div className="tiles">
            {[
              ["Tin đã đăng", c.publishedNews],
              ["Bản nháp", c.draftNews],
              ["Mục điều lệ", c.regulations],
              ["Bảng đấu", c.groups],
            ].map(([label, n]) => (
              <div key={label}>
                <strong>{n}</strong>
                {label}
              </div>
            ))}
          </div>
          <div className="lastD">
            {c.withdrawn} đội rút lui · {c.rejected} đội bị từ chối
          </div>
        </section>
        {end && tasks.length > 0 && <Tasks tasks={tasks} go={go} />}
      </div>
      {!end && c.matches > 0 && (
        <button className="paper extrasD" onClick={() => go("competition")}>
          Lịch thi đấu · {c.live} đang đá · {c.upcoming} sắp tới · {c.overdue} quá giờ · {c.undated} chưa rõ
          giờ
          <ChevronRight size={16} />
        </button>
      )}
    </>
  );
}
export default function DashboardWorkspace({
  tournament,
  tournaments,
  onSelect,
  user,
  userCount,
  busy,
  loading,
  onRefresh,
  signOut,
  onGo,
}) {
  const { refreshSession } = useAuth();
  const [state, setState] = useState({ data: null, error: "", loading: true }),
    [version, setVersion] = useState(0);
  const id = tournament?.id;
  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    let active = true,
      timedOut = false;
    setState({ data: null, error: "", loading: true });
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 20000);
    authRequest("/api/manage?resource=dashboard&tournamentId=" + encodeURIComponent(id), {
      signal: controller.signal,
    })
      .then((data) => {
        if (!active) return;
        if (
          data?.tournamentId !== id ||
          !data.counts ||
          !Array.isArray(data.nextMatches) ||
          !Array.isArray(data.activity)
        )
          throw Error("Dữ liệu tổng quan không hợp lệ.");
        setState({ data, error: "", loading: false });
      })
      .catch((error) => {
        if (!active) return;
        setState({
          data: null,
          error: timedOut ? "Hết thời gian kết nối. Vui lòng thử lại." : error.message,
          loading: false,
        });
        if (error.status === 401) refreshSession();
      })
      .finally(() => clearTimeout(timer));
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [id, version, refreshSession]);
  const reload = () => setVersion((v) => v + 1);
  const go = (panel) => onGo(panel, id);
  return (
    <div className="dv">
      <div className="dr lead">
        <div>
          <h1>Tổng quan</h1>
          <p>
            Xin chào, <b>{user.displayName}</b>
          </p>
        </div>
        <div className="opt">
          <button
            disabled={loading || (!!id && state.loading)}
            onClick={() => {
              onRefresh();
              reload();
            }}
          >
            <RefreshCw size={15} />
            Cập nhật
          </button>
          <button disabled={busy} className="db" onClick={signOut}>
            <LogOut size={15} />
            Đăng xuất
          </button>
        </div>
      </div>
      {!id ? (
        <div className="paper emptyD">
          {loading ? (
            "Đang tải giải đấu…"
          ) : (
            <button onClick={() => go("tournaments")}>
              Chưa có giải đang quản lý · Xem giải đấu
              <ArrowRight size={15} />
            </button>
          )}
        </div>
      ) : state.error ? (
        <div className="paper emptyD" role="alert">
          {state.error}
          <button onClick={reload}>Thử lại</button>
          <select aria-label="Chọn giải khác" value={id} onChange={(e) => onSelect(e.target.value)}>
            {tournaments.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
      ) : state.loading ? (
        <div className="site-skeleton rounded-xl h-56 mt-5" role="status" aria-label="Đang tải thống kê" />
      ) : (
        <Overview d={state.data} t={tournament} {...{ tournaments, onSelect, go }} />
      )}
      <Summary {...{ tournaments, userCount, onGo }} />
    </div>
  );
}
