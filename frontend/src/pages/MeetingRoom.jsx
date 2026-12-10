import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import io from "socket.io-client";
import "./MeetingRoom.css";
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";
const socket = io(`${API_URL}`);
const stunUrl = "stun:https://google.com";
const MeetingRoom = () => {
  const navigate = useNavigate();
  const myVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const peerRef = useRef(null);
  const roomIdRef = useRef("");
  const chatEndRef = useRef(null);


  const [roomId, setRoomId] = useState("");
  const [inCall, setInCall] = useState(false);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [history, setHistory] = useState([]);

  const userName = localStorage.getItem("userName") || "Guest";
  const token = localStorage.getItem("token");

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const res = await fetch(`${API_URL}/api/v1/users/get_all_activity?token=${token}`);
      if (res.ok) setHistory(await res.json());
    } catch (err) {
      console.log(err);
    }
  };

  const saveHistory = async (code) => {
    try {
      await fetch(`${API_URL}/api/v1/users/add_to_activity`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, meeting_code: code }),
      });
      fetchHistory();
    } catch (err) {
      console.log(err);
    }
  };

  const startCamera = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    localStreamRef.current = stream;
    if (myVideoRef.current) myVideoRef.current.srcObject = stream;
  };

  const createPeer = () => {

    const peer = new RTCPeerConnection({
      iceServers: [{ urls: stunUrl }],
    });

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        peer.addTrack(track, localStreamRef.current);
      });
    }

    peer.ontrack = (event) => {
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = event.streams[0];
    };

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("ice-candidate", { roomId: roomIdRef.current, candidate: event.candidate });
      }
    };

    return peer;
  };

  const createInstantMeeting = () => {
    const randomCode = "meet-" + Math.floor(1000 + Math.random() * 9000);
    handleJoinRoom(randomCode);
  };


  const handleJoinRoom = async (customCode) => {
    const codeToJoin = customCode || roomId;
    if (!codeToJoin.trim()) return alert("Please enter a Meeting Code");

    setRoomId(codeToJoin);
    roomIdRef.current = codeToJoin;
    setInCall(true);

    await startCamera();
    socket.emit("join-room", codeToJoin);
    saveHistory(codeToJoin);
  };

  const toggleMic = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      audioTrack.enabled = !audioTrack.enabled;
      setIsMicOn(audioTrack.enabled);
    }
  };

  const toggleVideo = () => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      videoTrack.enabled = !videoTrack.enabled;
      setIsVideoOn(videoTrack.enabled);
    }
  };

  const shareScreen = async () => {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const screenTrack = screenStream.getVideoTracks()[0];
      myVideoRef.current.srcObject = screenStream;

      if (peerRef.current) {
        const sender = peerRef.current.getSenders().find((s) => s.track?.kind === "video");
        if (sender) sender.replaceTrack(screenTrack);
      }

      screenTrack.onended = () => {
        const cameraTrack = localStreamRef.current.getVideoTracks()[0];
        myVideoRef.current.srcObject = localStreamRef.current;
        if (peerRef.current) {
          const sender = peerRef.current.getSenders().find((s) => s.track?.kind === "video");
          if (sender) sender.replaceTrack(cameraTrack);
        }
      };
    } catch (err) {
      console.log("Screen share cancelled");
    }
  };

  const endCall = () => {
    // 1. localStreamRef ke saare tracks band karein
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }

    // 2. Agar myVideoRef mein koi screen/camera stream bachi ho toh use bhi band karein
    if (myVideoRef.current && myVideoRef.current.srcObject) {
      myVideoRef.current.srcObject.getTracks().forEach((track) => track.stop());
      myVideoRef.current.srcObject = null;
    }

    // 3. Remote video aur PeerConnection band karein
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
    if (peerRef.current) {
      peerRef.current.close();
      peerRef.current = null;
    }

    // 4. Socket room chhodein aur states reset karein
    socket.emit("leave-room", roomIdRef.current);
    roomIdRef.current = "";
    setIsMicOn(true);
    setIsVideoOn(true);
    setMessages([]);
    setInCall(false);
  };

  const handleSendMessage = (quickEmoji) => {
    const textToSend = typeof quickEmoji === "string" ? quickEmoji : message;
    if (!textToSend.trim()) return;

    const timeNow = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    socket.emit("send-message", roomIdRef.current, {
      sender: userName,
      text: textToSend,
      time: timeNow,
    });

    if (typeof quickEmoji !== "string") setMessage("");
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);


  const handleLogout = () => {
    endCall();
    localStorage.clear();
    navigate("/login");
  };
  useEffect(() => {
    socket.on("user-joined", async () => {
      peerRef.current = createPeer();
      const offer = await peerRef.current.createOffer();
      await peerRef.current.setLocalDescription(offer);
      socket.emit("offer", { roomId: roomIdRef.current, offer });
    });

    socket.on("offer", async (offer) => {
      peerRef.current = createPeer();
      await peerRef.current.setRemoteDescription(offer);
      const answer = await peerRef.current.createAnswer();
      await peerRef.current.setLocalDescription(answer);
      socket.emit("answer", { roomId: roomIdRef.current, answer });
    });

    socket.on("answer", async (answer) => {
      await peerRef.current.setRemoteDescription(answer);
    });

    socket.on("ice-candidate", async (candidate) => {
      if (peerRef.current) {
        await peerRef.current.addIceCandidate(candidate);
      }
    });

    socket.on("user-left", () => {
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
      if (peerRef.current) {
        peerRef.current.close();
        peerRef.current = null;
      }
    });

    socket.on("receive-message", (msgData) => {
      setMessages((prev) => [...prev, msgData]);
    });

    return () => {
      socket.off("user-joined");
      socket.off("offer");
      socket.off("answer");
      socket.off("ice-candidate");
      socket.off("user-left");
      socket.off("receive-message");
    };
  }, []);

  return (
    <div className="meeting-page">
      <header className="navbar">
        <h2 style={{ color: "#2d8cff" }}>ZoomClone</h2>
        <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
          <span>Hi, <b>{userName}</b></span>
          <button onClick={handleLogout} className="logout-btn">Logout</button>
        </div>
      </header>
      {!inCall ? (
        <div className="lobby-wrapper">
          {/* Left Hero Section */}
          <div className="lobby-left">
            <div className="hero-badge">
              <span className="pulse-dot"></span>
              HD Peer-to-Peer Video • Zero Latency
            </div>

            <h1 className="hero-title">
              Video calls and meetings for everyone.
            </h1>
            <p className="hero-subtitle">
              Connect, collaborate, and share your screen in real time with crystal-clear WebRTC video and instant room chat.
            </p>

            {/* Instant Meeting + Join Code Bar */}
            <div className="action-row">
              <button className="new-meeting-btn" onClick={createInstantMeeting}>
                + New Meeting
              </button>

              <div className="join-input-group">
                <input
                  className="join-code-input"
                  placeholder="Enter a meeting code"
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                />
                <button className="join-code-btn" onClick={() => handleJoinRoom()}>
                  Join
                </button>
              </div>
            </div>

            {/* Recent Meetings History */}
            {history.length > 0 && (
              <div style={{ maxWidth: "480px" }}>
                <h4 style={{ marginBottom: "10px", color: "#9ca3af", fontSize: "0.9rem" }}>
                  Recent Meetings
                </h4>
                {history.slice(0, 3).map((item) => (
                  <div key={item._id} className="history-item">
                    <span style={{ fontWeight: "500" }}>#{item.meetingCode}</span>
                    <button className="rejoin-btn" onClick={() => handleJoinRoom(item.meetingCode)}>
                      Rejoin
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Animated Floating Preview Card */}
          <div className="lobby-right">
            <div className="glow-orb"></div>
            <div className="floating-card">
              <div className="clock-widget">
                <div style={{ fontSize: "2rem", fontWeight: "700", color: "#fff" }}>
                  {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </div>
                <div style={{ color: "#94a3b8", fontSize: "0.9rem", marginTop: "4px" }}>
                  {new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}
                </div>
              </div>

              <div className="mock-participants">
                <div className="mock-tile">
                  <div className="avatar-circle" style={{ background: "linear-gradient(135deg, #3b82f6, #2563eb)" }}>
                    {userName.charAt(0).toUpperCase()}
                  </div>
                  <div style={{ fontSize: "0.85rem", fontWeight: "600" }}>{userName}</div>
                  <div style={{ fontSize: "0.75rem", color: "#22c55e", marginTop: "2px" }}>Ready to join</div>
                </div>

                <div className="mock-tile">
                  <div className="avatar-circle" style={{ background: "linear-gradient(135deg, #f97316, #ea580c)" }}>
                    HD
                  </div>
                  <div style={{ fontSize: "0.85rem", fontWeight: "600" }}>Screen Share</div>
                  <div style={{ fontSize: "0.75rem", color: "#9ca3af", marginTop: "2px" }}>1080p WebRTC</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (

        <div className="meeting-container">
          <div className="video-section">
            <div className="video-grid">
              <div className="video-wrapper">
                <video ref={myVideoRef} autoPlay playsInline muted className="video-box" />
                <span className="name-tag">{userName} (You)</span>
              </div>
              <div className="video-wrapper">
                <video ref={remoteVideoRef} autoPlay playsInline className="video-box" />
                <span className="name-tag">Participant</span>
              </div>
            </div>

            <div className="controls-bar">
              <button onClick={toggleMic} className={isMicOn ? "control-btn" : "danger-btn"}>
                {isMicOn ? "Mute Mic" : "Unmute Mic"}
              </button>
              <button onClick={toggleVideo} className={isVideoOn ? "control-btn" : "danger-btn"}>
                {isVideoOn ? "Stop Video" : "Start Video"}
              </button>
              <button onClick={shareScreen} className="control-btn">
                Share Screen
              </button>
              <button onClick={endCall} className="end-btn">
                End Call
              </button>
            </div>
          </div>

          <div className="chat-sidebar">
            <div className="chat-header">
              💬 Live Chat <span style={{ color: "#38bdf8", fontSize: "0.85rem" }}>({roomId})</span>
            </div>

            <div className="chat-messages">
              {messages.length === 0 && (
                <p style={{ color: "#6b7280", textAlign: "center", marginTop: "30px", fontSize: "0.88rem" }}>
                  No messages yet. Say hello! 👋
                </p>
              )}

              {messages.map((m, i) => {
                const isOwn = m.sender === userName;
                return (
                  <div key={i} className={`msg-row ${isOwn ? "own" : "other"}`}>
                    {!isOwn && (
                      <div className="msg-avatar">
                        {m.sender.charAt(0).toUpperCase()}
                      </div>
                    )}

                    <div className={`msg-bubble ${isOwn ? "own" : "other"}`}>
                      <div className="msg-meta">
                        <span className="msg-sender">{isOwn ? "You" : m.sender}</span>
                        <span className="msg-time">{m.time || ""}</span>
                      </div>
                      <div className="msg-text">{m.text}</div>
                    </div>
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>

            {/* Quick Emoji Reactions */}
            <div className="emoji-bar">
              {["👍", "👏", "🔥", "❤️", "😂"].map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  className="emoji-btn"
                  onClick={() => handleSendMessage(emoji)}
                >
                  {emoji}
                </button>
              ))}
            </div>

            <div className="chat-input-area">
              <input
                className="chat-input"
                placeholder="Type a message..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
              />
              <button onClick={() => handleSendMessage()} className="send-btn">
                Send
              </button>
            </div>
          </div>

        </div>
      )}
    </div>
  );
};

export default MeetingRoom;
