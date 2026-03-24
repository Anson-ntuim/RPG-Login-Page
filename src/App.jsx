import React, { useEffect, useRef, useState } from "react";
import { CLUES, LOCK_AFTER, buildExpectedPassword } from "./config";

const STORAGE = {
	key: (teamId) => `TEAM_RECORD:${teamId}`,
	async get(teamId) {
		try {
			const v = localStorage.getItem(this.key(teamId));
			return v ? JSON.parse(v) : null;
		} catch {
			return null;
		}
	},
	async set(teamId, data) {
		localStorage.setItem(this.key(teamId), JSON.stringify(data));
	},
	async reset(teamId) {
		localStorage.setItem(
			this.key(teamId),
			JSON.stringify({
				attempts: 0,
				locked: false,
				successAttempts: null,
				lastAttemptAt: null,
			}),
		);
	},
	async clearAll() {
		const keys = Object.keys(localStorage).filter((k) =>
			k.startsWith("TEAM_RECORD:"),
		);
		keys.forEach((k) => localStorage.removeItem(k));
	},
};

function useTeamRecord(teamId) {
	const [record, setRecord] = useState({
		attempts: 0,
		locked: false,
		successAttempts: null,
		lastAttemptAt: null,
	});
	useEffect(() => {
		let mounted = true;
		(async () => {
			if (!teamId) {
				mounted &&
					setRecord({
						attempts: 0,
						locked: false,
						successAttempts: null,
						lastAttemptAt: null,
					});
				return;
			}
			const data = await STORAGE.get(teamId);
			mounted &&
				setRecord(
					data || {
						attempts: 0,
						locked: false,
						successAttempts: null,
						lastAttemptAt: null,
					},
				);
		})();
		return () => {
			mounted = false;
		};
	}, [teamId]);
	const save = async (next) => {
		setRecord(next);
		if (teamId) await STORAGE.set(teamId, next);
	};
	const reset = async () => {
		const initial = {
			attempts: 0,
			locked: false,
			successAttempts: null,
			lastAttemptAt: null,
		};
		setRecord(initial);
		if (teamId) await STORAGE.set(teamId, initial);
	};
	return { record, save, reset };
}

function beep(duration = 300, freq = 700) {
	try {
		const ctx = new (window.AudioContext || window.webkitAudioContext)();
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();
		osc.type = "square";
		osc.frequency.setValueAtTime(freq, ctx.currentTime);
		osc.connect(gain);
		gain.connect(ctx.destination);
		gain.gain.setValueAtTime(0.04, ctx.currentTime);
		osc.start();
		setTimeout(() => {
			osc.stop();
			ctx.close();
		}, duration);
	} catch {}
}

export default function App() {
	const [teamId, setTeamId] = useState("");
	const [password, setPassword] = useState("");
	const { record, save, reset } = useTeamRecord(teamId.trim());
	const [result, setResult] = useState(null); // null | { kind: 'success'|'locked'|'police' }
	const [alarming, setAlarming] = useState(false);
	const [adminMode, setAdminMode] = useState(false);
	const [adminTargetTeam, setAdminTargetTeam] = useState("");
	const holdTimer = useRef(null);

	useEffect(() => {
		setResult(null);
	}, [teamId]);

	const remain = Math.max(0, LOCK_AFTER - (record.attempts || 0));

	function triggerAlarm() {
		setAlarming(true);
		beep(350, 880);
		setTimeout(() => setAlarming(false), 800);
	}

	async function onSubmit() {
		const tid = teamId.trim();
		if (!tid) {
			alert("請輸入小隊編號");
			return;
		}
		if (record.locked) {
			setResult({ kind: "locked" });
			return;
		}
		const expected = "pingxiangsocute<3";
		const candidate = String(password).trim().toLowerCase();

		const attempts = (record.attempts || 0) + 1;
		if (candidate === expected) {
			const next = {
				attempts: record.attempts || 0,
				locked: false,
				successAttempts: attempts,
				lastAttemptAt: Date.now(),
			};
			await save(next);
			setResult({ kind: "success" });
			return;
		}
		const locked = attempts >= LOCK_AFTER;
		await save({
			attempts,
			locked,
			successAttempts: null,
			lastAttemptAt: Date.now(),
		});
		triggerAlarm();
		setResult(locked ? { kind: "locked" } : { kind: "police" });
	}

	function ResultArea() {
		if (!result) return null;
		if (result.kind === "success") {
			const used = record.successAttempts ?? (record.attempts || 1);
			const firstTry = used === 1;
			const withinThree = used <= 3;
			return (
				<div className="card ok">
					<div className="title">登入成功</div>
					<div>你取得了證據！</div>
					{firstTry ? (
						<>
							<div style={{ marginTop: 6, color: "#93c5fd" }}>
								額外資訊
							</div>
							<div>{CLUES.extraGossip}</div>
						</>
					) : withinThree ? (
						<div style={{ marginTop: 6 }}>（三次內成功，僅提供證據）</div>
					) : null}
				</div>
			);
		}
		if (result.kind === "locked") {
			return (
				<div className="card lock">
					<div className="title">帳號已鎖定</div>
					<div>該小隊已錯誤達 {LOCK_AFTER} 次，無法再嘗試。</div>
				</div>
			);
		}
		if (result.kind === "police") {
			return (
				<div className="card warn">
					<div className="title">警報！</div>
					<div>密碼錯誤，動靜太大，可能引來附近警察注意。</div>
				</div>
			);
		}
		return null;
	}

	async function adminReset(team) {
		if (!team) return;
		await STORAGE.reset(team.trim());
		if (teamId.trim() === team.trim()) await reset();
		alert(`小隊 ${team} 狀態已重置`);
	}
	async function adminClearAll() {
		await STORAGE.clearAll();
		if (teamId) await reset();
		alert("全部小隊狀態已清空");
	}

	function Title() {
		const startHold = () => {
			if (holdTimer.current) return;
			holdTimer.current = setTimeout(() => {
				setAdminMode((v) => !v);
				clearTimeout(holdTimer.current);
				holdTimer.current = null;
			}, 2000);
		};
		const cancelHold = () => {
			if (holdTimer.current) {
				clearTimeout(holdTimer.current);
				holdTimer.current = null;
			}
		};
		return (
			<div
				className="title"
				onMouseDown={startHold}
				onMouseUp={cancelHold}
				onMouseLeave={cancelHold}
				onTouchStart={startHold}
				onTouchEnd={cancelHold}
			>
				社群網站（模擬）
			</div>
		);
	}

	return (
		<div className={"container" + (alarming ? " alarm" : "")}>
			<Title />

			<div className="panel">
				<label className="label">小隊編號</label>
				<input
					className="input"
					placeholder="例如 7"
					value={teamId}
					onChange={(e) => setTeamId(e.target.value)}
					inputMode="numeric"
				/>
				<div className="muted">
					依小隊獨立計數，錯誤滿 {LOCK_AFTER} 次鎖定。
				</div>
			</div>

			<div className="panel">
				<label className="label">密碼</label>
				<input
					className="input"
					type="password"
					placeholder="輸入密碼"
					value={password}
					onChange={(e) => setPassword(e.target.value)}
				/>
				{teamId ? (
					<div className="muted">
						目前已錯誤：{record.attempts || 0} 次（剩餘{" "}
						{Math.max(0, LOCK_AFTER - (record.attempts || 0))} 次）
					</div>
				) : null}
				{record.locked ? (
					<div className="muted" style={{ color: "#fda4af" }}>
						此小隊帳號已鎖定
					</div>
				) : null}
				<button className="btn" onClick={onSubmit}>
					登入
				</button>
			</div>

			<ResultArea />

			<div className="panel">
				<div className="section-title">崴崴提供的線索（部分）</div>
				<div className="muted">- 社群網站需要密碼才能登入。</div>
				<div className="muted">- 家寧有把線索藏在工作室，去找找看！</div>
				<div className="muted">- 密碼不分大小寫。</div>
			</div>

			<div className="panel">
				<div className="section-title">GM 設定（顯示中）</div>
				<div className="muted">
					artistEnName: {String(CLUES.artistEnName)}
				</div>
				<div className="muted">
					studioDoorNum: {String(CLUES.studioDoorNum)}
				</div>
				<div className="muted">
					規則：&lt;artistEnName&gt;@&lt;studioDoorNum&gt;-&lt;teamId&gt;
				</div>
			</div>

			{adminMode && (
				<div className="panel admin">
					<div className="section-title">管理面板</div>
					<input
						className="input"
						placeholder="目標小隊編號"
						value={adminTargetTeam}
						onChange={(e) => setAdminTargetTeam(e.target.value)}
						inputMode="numeric"
					/>
					<div style={{ display: "flex", gap: 12, marginTop: 12 }}>
						<button
							className="btn secondary"
							onClick={() =>
								adminTargetTeam && adminReset(adminTargetTeam)
							}
						>
							重置該隊伍
						</button>
						<button className="btn danger" onClick={adminClearAll}>
							清空全部
						</button>
					</div>
				</div>
			)}

			<div className="panel">
				<div className="section-title">安全與用途</div>
				<div className="muted">
					此頁僅供劇本模擬用途，不鼓勵任何真實入侵或規避執法的行為。
				</div>
			</div>
		</div>
	);
}
