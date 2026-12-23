/* eslint-disable */
import React from "react";
import BackButton from "../shared/BackButton";
import QuizAttemptBreakdown from "../shared/QuizAttemptBreakdown";
import {
  Box,
  Button,
  Flex,
  Heading,
  Stack,
  Text,
  useDisclosure,
  Icon,
  Spinner,
  VStack,
  HStack,
  Drawer,
  DrawerOverlay,
  DrawerContent,
  DrawerHeader,
  Badge,
  DrawerBody,
  DrawerCloseButton,
  Input,
  useColorModeValue,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  FormControl,
  IconButton,
  Grid,
  Progress
} from "@chakra-ui/react";
import { FaPlayCircle, FaFilePdf, FaLock, FaCheckCircle, FaBrain } from "react-icons/fa";
import {
  FileText,
  ExternalLink,
  Download,
  MessageSquare,
  Calendar,
  BookOpen,
  BarChart2,
  CheckCircle2,
  XCircle,
  Bot,
  CornerDownRight,
  Award,
  AlertTriangle,
  ClipboardList,
  Mic,
  X,
  ChevronLeft,
  ChevronRight,
  Play,
  Layers,
  Presentation
} from "lucide-react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect, useCallback } from "react";
// import Payment from "../../Pages/Payment/Payment";
import convertDateFormat from "../../Redux/AdminReducer/action";
import { capitalizeFirstLetter } from "../../Redux/UserReducer/action";
import Navbar from "../UserComponents/UserNavbar";
import { useSelector } from "react-redux";
import Quiz from "./Quiz";
import axios from "axios";
import { useModalToast } from "../../context/GlobalModalToast";

const YouTubeResumer = ({ videoUrl, sectionId, courseId, initialTime, onComplete, token }) => {
  const containerRef = React.useRef(null);
  const intervalRef = React.useRef(null);
  const playerRef = React.useRef(null);
  const maxWatchedRef = React.useRef(initialTime || 0);
  const saveTickRef = React.useRef(0);

  let videoId = '';
  if (videoUrl.includes('embed/')) {
    videoId = videoUrl.split('embed/')[1]?.split('?')[0];
  } else if (videoUrl.includes('v=')) {
    videoId = videoUrl.split('v=')[1]?.split('&')[0];
  } else if (videoUrl.includes('youtu.be/')) {
    videoId = videoUrl.split('youtu.be/')[1]?.split('?')[0];
  } else {
    videoId = videoUrl.split('/').pop()?.split('?')[0];
  }

  // Pause when user switches tab or minimises window
  React.useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && playerRef.current && playerRef.current.pauseVideo) {
        try {
          playerRef.current.pauseVideo();
        } catch (e) {
          // ignore if player not ready
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  React.useEffect(() => {
    let isCancelled = false;
    if (!window.YT) {
      const existingScript = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
      if (!existingScript) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        const firstScriptTag = document.getElementsByTagName('script')[0];
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
      }
    }

    let player;
    const container = containerRef.current;

    const initPlayer = () => {
      if (isCancelled || !container || !window.YT?.Player) return;
      container.innerHTML = '';
      const mountEl = document.createElement('div');
      mountEl.style.width = '100%';
      mountEl.style.height = '100%';
      container.appendChild(mountEl);

      player = new window.YT.Player(mountEl, {
        videoId,
        width: '100%',
        height: '100%',
        playerVars: {
          origin: window.location.origin,
          start: Math.floor(initialTime || 0),
          rel: 0
        },
        events: {
          onReady: (event) => {
            playerRef.current = event.target;
            if (initialTime > 0) {
              event.target.seekTo(initialTime, true);
              maxWatchedRef.current = initialTime;
            }
          },
          onStateChange: async (event) => {
            if (event.data === window.YT.PlayerState.PLAYING) {
              // Poll every 2s so seek-ahead is caught quickly
              intervalRef.current = setInterval(async () => {
                if (player && player.getCurrentTime) {
                  const currentTime = Math.round(player.getCurrentTime());
                  const duration = Math.round(player.getDuration());

                  maxWatchedRef.current = Math.max(maxWatchedRef.current, currentTime);

                  // Save furthest-watched position every 4s (every 2nd tick)
                  saveTickRef.current += 1;
                  if (saveTickRef.current % 2 === 0 && maxWatchedRef.current > 0) {
                    try {
                      const reqToken = token || JSON.parse(localStorage.getItem('user'))?.token || "";
                      const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/enrollments/video-progress`, {
                        courseId,
                        sectionId,
                        position: maxWatchedRef.current,
                        duration
                      }, {
                        headers: { Authorization: `Bearer ${reqToken}` }
                      });
                      if (res.data && onComplete) {
                        onComplete(res.data);
                      }
                    } catch (e) {
                      console.log("Error saving position", e);
                    }
                  }
                }
              }, 2000);
            } else {
              clearInterval(intervalRef.current);
              // Save furthest-watched position on pause too
              if (event.data === window.YT.PlayerState.PAUSED && playerRef.current && maxWatchedRef.current > 0) {
                try {
                  const reqToken = token || JSON.parse(localStorage.getItem('user'))?.token || "";
                  const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/enrollments/video-progress`, {
                    courseId,
                    sectionId,
                    position: maxWatchedRef.current,
                    duration: Math.round(playerRef.current.getDuration?.() || 0)
                  }, {
                    headers: { Authorization: `Bearer ${reqToken}` }
                  });
                  if (res.data && onComplete) {
                    onComplete(res.data);
                  }
                } catch (e) {
                  console.log("Error saving position on pause", e);
                }
              }
              if (event.data === window.YT.PlayerState.ENDED) {
                try {
                  const reqToken = token || JSON.parse(localStorage.getItem('user'))?.token || "";
                  const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/enrollments/progress`, {
                    courseId,
                    sectionId
                  }, {
                    headers: { Authorization: `Bearer ${reqToken}` }
                  });
                  if (onComplete) onComplete(res.data?.enrollment || res.data);
                } catch (e) {
                  console.log("Error marking video completed", e);
                }
              }
            }
          }
        }
      });
    };

    let pollTimer = null;
    if (window.YT && window.YT.Player) {
      initPlayer();
    } else {
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof prevReady === 'function') prevReady();
        initPlayer();
      };
      pollTimer = setInterval(() => {
        if (window.YT && window.YT.Player) {
          clearInterval(pollTimer);
          initPlayer();
        }
      }, 150);
    }

    return () => {
      isCancelled = true;
      if (pollTimer) clearInterval(pollTimer);
      clearInterval(intervalRef.current);
      playerRef.current = null;
      if (player && player.destroy) {
        try {
          player.destroy();
        } catch (e) {
          // ignore cleanup errors
        }
      }
      if (container) {
        container.innerHTML = '';
      }
    };
  }, [videoId, sectionId, courseId, initialTime, onComplete, token]);

  return (
    <div
      ref={containerRef}
      style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
    />
  );
};

const LocalVideoResumer = ({ videoUrl, sectionId, courseId, initialTime, onComplete, token }) => {
  const videoRef = React.useRef(null);
  const intervalRef = React.useRef(null);
  const maxWatchedRef = React.useRef(initialTime || 0);
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    if (videoRef.current) {
      videoRef.current.load();
    }
  }, [videoUrl]);

  // Pause when user switches tab or minimises window
  React.useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && videoRef.current && !videoRef.current.paused) {
        videoRef.current.pause();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    if (!video.seeking) {
      if (video.currentTime > maxWatchedRef.current) {
        if (video.currentTime - maxWatchedRef.current <= 1.5) {
          maxWatchedRef.current = video.currentTime;
        } else {
          video.currentTime = maxWatchedRef.current;
        }
      }
    }
  };

  const handleSeeking = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.currentTime > maxWatchedRef.current + 0.5) {
      video.currentTime = maxWatchedRef.current;
    }
  };

  const handleSeeked = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.currentTime > maxWatchedRef.current + 0.5) {
      video.currentTime = maxWatchedRef.current;
    }
  };

  const saveProgress = async () => {
    if (!videoRef.current || maxWatchedRef.current <= 0) return;
    const duration = Math.round(videoRef.current.duration || 0);
    try {
      const reqToken = token || JSON.parse(localStorage.getItem('user'))?.token || "";
      const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/enrollments/video-progress`, {
        courseId,
        sectionId,
        position: Math.round(maxWatchedRef.current),
        duration
      }, {
        headers: { Authorization: `Bearer ${reqToken}` }
      });
      if (res.data && onComplete) {
        onComplete(res.data);
      }
    } catch (e) {
      console.log("Error saving local video position", e);
    }
  };

  const handlePlay = () => {
    clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      if (videoRef.current && maxWatchedRef.current > 0) {
        saveProgress();
      }
    }, 4000);
  };

  const handlePause = () => {
    clearInterval(intervalRef.current);
    saveProgress();
  };

  const handleEnded = async () => {
    clearInterval(intervalRef.current);
    try {
      const reqToken = token || JSON.parse(localStorage.getItem('user'))?.token || "";
      const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/enrollments/progress`, {
        courseId,
        sectionId
      }, {
        headers: { Authorization: `Bearer ${reqToken}` }
      });
      if (onComplete) onComplete(res.data?.enrollment || res.data);
    } catch (e) {
      console.log("Error marking local video completed", e);
    }
  };

  React.useEffect(() => {
    return () => {
      clearInterval(intervalRef.current);
    };
  }, []);

  const onLoadedMetadata = () => {
    setLoaded(true);
    if (videoRef.current && initialTime > 0) {
      videoRef.current.currentTime = initialTime;
      maxWatchedRef.current = initialTime;
    }
  };

  return (
    <video
      ref={videoRef}
      src={videoUrl}
      controls
      onPlay={handlePlay}
      onPause={handlePause}
      onEnded={handleEnded}
      onLoadedMetadata={onLoadedMetadata}
      onTimeUpdate={handleTimeUpdate}
      onSeeking={handleSeeking}
      onSeeked={handleSeeked}
      style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', borderRadius: '12px', backgroundColor: 'transparent' }}
    />
  );
};

const PdfInlineViewer = ({ url, title }) => {
  const [blobUrl, setBlobUrl] = React.useState(null);
  const [loadingPdf, setLoadingPdf] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    let objectUrl = null;
    setLoadingPdf(true);

    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load PDF');
        return res.blob();
      })
      .then((blob) => {
        if (!active) return;
        const pdfBlob = new Blob([blob], { type: 'application/pdf' });
        objectUrl = URL.createObjectURL(pdfBlob);
        setBlobUrl(objectUrl);
      })
      .catch(() => {
        if (active) setBlobUrl(null);
      })
      .finally(() => {
        if (active) setLoadingPdf(false);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);

  if (loadingPdf) {
    return (
      <Flex h="100%" align="center" justify="center" direction="column" gap={3}>
        <Spinner size="lg" color="purple.500" />
        <Text fontSize="sm" color="gray.500">Loading document...</Text>
      </Flex>
    );
  }

  return (
    <iframe
      src={`${blobUrl || url}#toolbar=0`}
      width="100%"
      height="100%"
      title={title}
      style={{ border: 'none' }}
    />
  );
};

export default function SinglePage() {
  const textColor = useColorModeValue("gray.800", "gray.100");
  const subTextColor = useColorModeValue("gray.600", "gray.400");

  const pageBg = useColorModeValue("gray.50", "#0D0F14"); // Deep sleek dark background for dark mode
  
  // Resolving useColorModeValue inline hooks
  const boxBorderColor = useColorModeValue("gray.200", "whiteAlpha.200");
  const surfaceBg = useColorModeValue("white", "#151922");
  const subtleSurfaceBg = useColorModeValue("gray.50", "whiteAlpha.50");
  const chatBgColor = useColorModeValue("white", "whiteAlpha.50");
  const chatInputBg = useColorModeValue("gray.50", "whiteAlpha.50");
  const lockedBgColor = useColorModeValue("gray.100", "whiteAlpha.100");
  const defaultIconBg = useColorModeValue("purple.100", "whiteAlpha.200");
  const defaultIconColor = useColorModeValue("purple.600", "purple.300");
  const contentBoxShadow = useColorModeValue("xl", "2xl");

  const askAiTextColor = useColorModeValue("gray.600", "gray.400");
  const playlistActiveBg = useColorModeValue("purple.100", "whiteAlpha.200");
  const playlistHoverBg = useColorModeValue("gray.100", "whiteAlpha.300");
  const playlistBg = useColorModeValue("gray.50", "whiteAlpha.50");

  // Transcript panel colours (readable in both light and dark mode)
  const transcriptBg = useColorModeValue("white", "#131826");
  const transcriptHeaderBg = useColorModeValue("#F5F3FF", "#1A2033");
  const transcriptBorder = useColorModeValue("purple.100", "whiteAlpha.200");
  const transcriptHeading = useColorModeValue("purple.700", "purple.300");
  const transcriptText = useColorModeValue("gray.700", "gray.200");

  // Quiz attempt history colours
  const attemptPassBg = useColorModeValue("green.50", "rgba(16, 185, 129, 0.12)");
  const attemptPassBorder = useColorModeValue("green.200", "rgba(16, 185, 129, 0.35)");
  const attemptPassText = useColorModeValue("green.700", "green.300");
  const attemptFailBg = useColorModeValue("red.50", "rgba(239, 68, 68, 0.12)");
  const attemptFailBorder = useColorModeValue("red.200", "rgba(239, 68, 68, 0.35)");
  const attemptFailText = useColorModeValue("red.700", "red.300");

  const [res, setRes] = useState({});
  const [recommendedCourses, setRecommendedCourses] = useState([]);
  const { toast } = useModalToast();
  const [enrollment, setEnrollment] = useState(null);
  const [showQuiz, setShowQuiz] = useState(false);
  const [selectedSection, setSelectedSection] = useState(null);
  // Transcript is collapsed by default; the viewer's choice is remembered in this browser
  const [showTranscript, setShowTranscript] = useState(() => {
    try { return localStorage.getItem('showTranscript') === 'true'; } catch { return false; }
  });
  const toggleTranscript = () => {
    setShowTranscript(prev => {
      try { localStorage.setItem('showTranscript', String(!prev)); } catch { /* storage unavailable */ }
      return !prev;
    });
  };
  const [loading, setLoading] = useState(true);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [error, setError] = useState(null);
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const userStore = useSelector((store) => store.UserReducer);

  const { isOpen: isAiOpen, onOpen: onAiOpen, onClose: onAiClose } = useDisclosure();
  const [aiInput, setAiInput] = useState("");
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [askAi, setAskAi] = useState(false);
  const [replyingToId, setReplyingToId] = useState(null);
  const [replyInput, setReplyInput] = useState("");
  const [expandedReplies, setExpandedReplies] = useState({});

  const handleSendReply = async (threadId) => {
    if (!replyInput.trim()) return;
    const textToSend = replyInput;
    setReplyInput("");
    setReplyingToId(null);
    if (askAi) setIsAiLoading(true);

    try {
      const token = userStore?.token || JSON.parse(localStorage.getItem('user'))?.token;
      await axios.post(`${process.env.REACT_APP_API_URL}/api/courses/${id}/chat/${threadId}/reply`, {
        message: textToSend,
        askAi: askAi
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setExpandedReplies(prev => ({ ...prev, [threadId]: true }));
      getSinglePageData(id);
    } catch (err) {
      console.error(err);
      toast({ title: "Failed to post reply", status: "error" });
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleSendAi = async (customPrompt) => {
    const textToSend = customPrompt || aiInput;
    if (!textToSend.trim()) return;

    // Optimistically clear input
    setAiInput("");
    if (askAi) setIsAiLoading(true);

    try {
      const token = userStore?.token || JSON.parse(localStorage.getItem('user'))?.token;
      await axios.post(`${process.env.REACT_APP_API_URL}/api/courses/${id}/chat`, {
        message: textToSend,
        askAi: askAi
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Refresh course data to get updated threads
      getSinglePageData(id);
    } catch (err) {
      console.error(err);
      toast({ title: "Failed to post message", status: "error" });
    } finally {
      setIsAiLoading(false);
    }
  };

  // Tracks the course currently on screen so responses for a previous course are ignored
  const activeCourseIdRef = React.useRef(id);
  activeCourseIdRef.current = id;

  // Lightweight progress updater so video playback/seeking never triggers a full-page loading spinner
  const handleVideoProgressUpdate = useCallback((data) => {
    if (!data) return;
    setEnrollment((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        progress: data.progress !== undefined ? data.progress : prev.progress,
        completedSections: data.completedSections || prev.completedSections,
        videoPositions: data.videoPositions || prev.videoPositions,
      };
    });
  }, []);

  const getSinglePageData = useCallback(async (id) => {
    const token = userStore?.token || JSON.parse(localStorage.getItem('user'))?.token;
    const isStale = () => activeCourseIdRef.current !== id;
    setLoading(true);
    setError(null);
    try {
      const courseRes = await axios.get(`${process.env.REACT_APP_API_URL}/api/courses/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (isStale()) return;
      setRes({ course: courseRes.data });
      // Keep the open module in sync with freshly loaded course data
      setSelectedSection(prev => (prev ? courseRes.data.sections?.find(s => s._id === prev._id) || null : prev));

      try {
        const allRes = await axios.get(`${process.env.REACT_APP_API_URL}/api/courses`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (isStale()) return;
        const others = (allRes.data.course || []).filter(c => c._id !== id);
        setRecommendedCourses(others.slice(0, 4));
      } catch (e) {
        console.log("Failed to fetch recommendations", e);
      }

      try {
        const enrollRes = await axios.get(`${process.env.REACT_APP_API_URL}/api/enrollments/my-courses`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (isStale()) return;
        const currentEnroll = enrollRes.data.find(en => en.courseId && (en.courseId._id || en.courseId) === id);
        setEnrollment(currentEnroll);
      } catch (e) {
        console.log("Enrollment check failed (likely not enrolled)", e);
      }
    } catch (err) {
      if (isStale()) return;
      console.log(err);
      setError(err.response?.data?.message || "Failed to load course data");
    } finally {
      if (!isStale()) setLoading(false);
    }
  }, [userStore?.token]);

  const { isOpen: isOtpOpen, onOpen: onOtpOpen, onClose: onOtpClose } = useDisclosure();
  const { isOpen: isAttemptModalOpen, onOpen: onAttemptModalOpen, onClose: onAttemptModalClose } = useDisclosure();
  const [selectedAttempt, setSelectedAttempt] = React.useState(null);
  const [otpInput, setOtpInput] = useState("");
  const [otpError, setOtpError] = useState("");
  const [isOtpSubmitting, setIsOtpSubmitting] = useState(false);

  const handleEnroll = async () => {
    const token = userStore?.token || JSON.parse(localStorage.getItem('user'))?.token;
    
    if (res?.course?.isInviteOnly) {
      setOtpInput("");
      setOtpError("");
      onOtpOpen();
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${process.env.REACT_APP_API_URL}/api/enrollments/enroll`, { 
        courseId: id
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      getSinglePageData(id);
    } catch (err) {
      console.log(err);
      toast({ title: err.response?.data?.message || "Failed to enroll in course", status: "info" });
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async () => {
    if (!otpInput.trim()) {
      setOtpError("Please enter a valid 6-digit OTP code.");
      return;
    }

    const token = userStore?.token || JSON.parse(localStorage.getItem('user'))?.token;
    setIsOtpSubmitting(true);
    setOtpError("");

    try {
      await axios.post(`${process.env.REACT_APP_API_URL}/api/enrollments/enroll`, {
        courseId: id,
        otp: otpInput.trim()
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      onOtpClose();
      setOtpInput("");
      getSinglePageData(id);
    } catch (err) {
      console.log(err);
      setOtpError(err.response?.data?.message || "Invalid OTP code. Please check your email.");
    } finally {
      setIsOtpSubmitting(false);
    }
  };

  const handleGenerateQuiz = async () => {
    const token = userStore?.token || JSON.parse(localStorage.getItem('user'))?.token;
    setIsGeneratingQuiz(true);
    try {
      await axios.post(`${process.env.REACT_APP_API_URL}/api/courses/${id}/generate-full-quiz`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      getSinglePageData(id);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || err.response?.data || "Failed to generate AI quiz. Make sure course has content.");
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  const [hasAttemptedOtp, setHasAttemptedOtp] = useState(false);

  const autoEnrollWithOTP = useCallback(async (otpCode) => {
    const token = userStore?.token || JSON.parse(localStorage.getItem('user'))?.token;
    if (!token) return;
    
    setLoading(true);
    setHasAttemptedOtp(true);
    try {
      await axios.post(`${process.env.REACT_APP_API_URL}/api/enrollments/enroll`, { 
        courseId: id,
        otp: otpCode.trim()
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      navigate(location.pathname, { replace: true });
      getSinglePageData(id);
    } catch (err) {
      console.log("Auto-enrollment failed", err);
      // Remove otp from url to stop loop even if it fails
      navigate(location.pathname, { replace: true });
    } finally {
      setLoading(false);
    }
  }, [id, location.pathname, navigate, userStore?.token, getSinglePageData]);

  const isCreatorOrAdmin = userStore?.role === 'admin' || userStore?.role === 'super_admin' || (res?.course?.createdBy === userStore?.userId);

  useEffect(() => {
    const query = new URLSearchParams(location.search);
    const otpParam = query.get("otp");
    if (otpParam && res?.course && !enrollment && !loading && !hasAttemptedOtp) {
      autoEnrollWithOTP(otpParam);
    }
  }, [location.search, res?.course, enrollment, loading, hasAttemptedOtp, autoEnrollWithOTP]);

  // Switching courses reuses this component, so clear the previous course's state first
  useEffect(() => {
    setRes({});
    setEnrollment(null);
    setSelectedSection(null);
    setShowQuiz(false);
  }, [id]);

  useEffect(() => {
    getSinglePageData(id);
  }, [id, getSinglePageData]);

  useEffect(() => {
    if ((enrollment || isCreatorOrAdmin) && !res?.course?.isLocked && !selectedSection && res?.course?.sections?.length > 0) {
      const incomplete = res.course.sections.find(
        section => !enrollment?.completedSections?.some(id => id.toString() === section._id.toString())
      );
      setSelectedSection(incomplete || res.course.sections[0]);
    }
  }, [enrollment, isCreatorOrAdmin, res?.course, selectedSection]);

  useEffect(() => {
    if (selectedSection && (selectedSection.type === 'documentation' || selectedSection.type === 'powerpoint') && enrollment) {
      const isAlreadyCompleted = enrollment.completedSections.some(id => id.toString() === selectedSection._id.toString());
      if (!isAlreadyCompleted) {
        const markDocumentationCompleted = async () => {
          try {
            const token = userStore?.token || JSON.parse(localStorage.getItem('user'))?.token;
            await axios.post(`${process.env.REACT_APP_API_URL}/api/enrollments/progress`, {
              courseId: id,
              sectionId: selectedSection._id
            }, {
              headers: { Authorization: `Bearer ${token}` }
            });
            setEnrollment(prev => {
              if (!prev) return null;
              const newCompleted = [...prev.completedSections];
              if (!newCompleted.some(id => id.toString() === selectedSection._id.toString())) {
                newCompleted.push(selectedSection._id);
              }
              const totalSections = res?.course?.sections?.length || 1;
              const newProgress = Math.round((newCompleted.length / totalSections) * 100);
              return {
                ...prev,
                completedSections: newCompleted,
                progress: newProgress
              };
            });
          } catch (e) {
            console.log("Error marking doc completed", e);
          }
        };
        markDocumentationCompleted();
      }
    }
  }, [selectedSection, enrollment?.completedSections, id, res?.course?.sections?.length, userStore?.token, enrollment]);

  const renderContent = () => {
    if (res?.course?.isLocked && !isCreatorOrAdmin) {
      return (
        <Box textAlign="center" p={10} bg="red.50" border="1px solid" borderColor="red.200" borderRadius="2xl" boxShadow="sm">
          <Icon as={FaLock} w={12} h={12} color="red.500" mb={4} />
          <Heading size="md" color="red.800">Sequential Learning Lock Active</Heading>
          <Text mt={3} color="red.700" fontWeight="bold" fontSize="sm">
            {res?.course?.lockReason || "This course is currently locked."}
          </Text>
          <Text mt={2} color="gray.600" fontSize="xs">
            To maintain company compliance standards, you must complete the previous course in this learning bundle first.
          </Text>
          <Button mt={6} colorScheme="red" size="sm" borderRadius="xl" onClick={() => navigate('/dashboard')}>
            Go to Dashboard
          </Button>
        </Box>
      );
    }

    if (!enrollment && !isCreatorOrAdmin) {
      return (
        <Box textAlign="center" p={10} bg="gray.100" borderRadius="md">
          <Icon as={FaLock} w={10} h={10} color="gray.500" mb={4} />
          <Heading size="md">Content Locked</Heading>
          <Text mt={2}>This course is provided by your company. Enroll to start learning.</Text>
          <Button mt={4} colorScheme="blue" isLoading={loading} onClick={handleEnroll}>Enroll Now</Button>
        </Box>
      );
    }

    if (!selectedSection) {
      return null;
    }

    if (selectedSection.type === 'video') {
      const initialTime = enrollment?.videoPositions?.find(
        vp => vp.sectionId.toString() === selectedSection._id.toString()
      )?.position || 0;

      const hasTranscript = Boolean(selectedSection.transcript && selectedSection.transcript.trim());
      const isTranscriptOpen = hasTranscript && showTranscript;

      return (
        <Flex direction={{ base: "column", lg: "row" }} gap={0} align="stretch" w="full" bg="#0B0F19">
          {/* Video Aspect Frame */}
          <Box flex={1} minW={0} bg="#0B0F19">
            <Box position="relative" w="full" pb="56.25%" h={0} overflow="hidden">
              {selectedSection.isVideoUpload ? (
                <LocalVideoResumer
                  key={selectedSection._id}
                  videoUrl={selectedSection.content}
                  sectionId={selectedSection._id}
                  courseId={id}
                  initialTime={initialTime}
                  onComplete={handleVideoProgressUpdate}
                />
              ) : (
                <YouTubeResumer
                  key={selectedSection._id}
                  videoUrl={selectedSection.content}
                  sectionId={selectedSection._id}
                  courseId={id}
                  initialTime={initialTime}
                  onComplete={handleVideoProgressUpdate}
                />
              )}
            </Box>
          </Box>

          {/* Clean Side Transcript Panel */}
          {isTranscriptOpen && (
            <Box
              w={{ base: "full", lg: "420px" }}
              flexShrink={0}
              position="relative"
              minH={{ base: "280px", lg: "auto" }}
              bg={transcriptBg}
              borderLeft={{ base: "none", lg: "1px solid" }}
              borderTop={{ base: "1px solid", lg: "none" }}
              borderColor={transcriptBorder}
              display="flex"
              flexDirection="column"
            >
              <Flex
                position={{ base: "relative", lg: "absolute" }}
                inset={0}
                direction="column"
                h="full"
                maxH={{ base: "320px", lg: "100%" }}
              >
                <Flex
                  px={4}
                  py={3}
                  bg={transcriptHeaderBg}
                  borderBottom="1px solid"
                  borderColor={transcriptBorder}
                  align="center"
                  justify="space-between"
                  flexShrink={0}
                >
                  <HStack spacing={2}>
                    <Flex
                      w={6}
                      h={6}
                      borderRadius="md"
                      bg="purple.500"
                      color="white"
                      align="center"
                      justify="center"
                    >
                      <Mic size={13} />
                    </Flex>
                    <Text
                      fontSize="xs"
                      fontWeight="800"
                      color={transcriptHeading}
                      textTransform="uppercase"
                      letterSpacing="0.8px"
                    >
                      Lecture Transcript
                    </Text>
                  </HStack>
                  <IconButton
                    size="xs"
                    variant="ghost"
                    color={transcriptHeading}
                    aria-label="Close transcript"
                    icon={<X size={14} />}
                    onClick={toggleTranscript}
                  />
                </Flex>
                <Box
                  p={4}
                  flex={1}
                  overflowY="auto"
                  sx={{
                    "&::-webkit-scrollbar": { width: "5px" },
                    "&::-webkit-scrollbar-thumb": {
                      background: "rgba(124, 58, 237, 0.25)",
                      borderRadius: "9999px",
                    },
                  }}
                >
                  <Text
                    fontSize="sm"
                    lineHeight="1.75"
                    color={transcriptText}
                    whiteSpace="pre-wrap"
                    textAlign="left"
                  >
                    {selectedSection.transcript}
                  </Text>
                </Box>
              </Flex>
            </Box>
          )}
        </Flex>
      );
    }

    if (selectedSection.type === 'documentation') {
      const isUrl = selectedSection.content && (
        selectedSection.content.startsWith('http://') || 
        selectedSection.content.startsWith('https://') || 
        selectedSection.content.startsWith('/uploads/') || 
        selectedSection.content.startsWith('/api/uploads/') || 
        selectedSection.content.startsWith('blob:')
      );

      if (!isUrl) {
        return (
          <VStack spacing={6} align="stretch" w="full">
            {/* Header Card */}
            <Box 
              p={6} 
              bg="rgba(107, 70, 193, 0.05)" 
              backdropFilter="blur(8px)" 
              borderRadius="2xl" 
              border="1px solid" 
              borderColor="purple.100" 
              boxShadow="sm"
            >
              <Heading size="md" color="purple.950" mb={1} display="flex" alignItems="center" gap={2}><FileText size={18} /> {selectedSection.title || "Lesson Document"}</Heading>
              <Text fontSize="xs" color="gray.600">Company Compliance Training & Study Materials</Text>
            </Box>

            {/* Premium Article Container */}
            <Box 
              p={8} 
              bg="white" 
              borderRadius="2xl" 
              border="1px solid" 
              borderColor="gray.200" 
              boxShadow="xl" 
              fontSize="md"
              lineHeight="tall"
              color="gray.800"
            >
              <div 
                style={{ 
                  fontFamily: "'Inter', sans-serif",
                  fontSize: "16px",
                  lineHeight: "1.8"
                }}
                dangerouslySetInnerHTML={{ __html: selectedSection.content }} 
              />
            </Box>
          </VStack>
        );
      }

      const baseUrl = selectedSection.content.startsWith('/') ? `${process.env.REACT_APP_API_URL}${selectedSection.content}` : selectedSection.content;
      const embedUrl = `${baseUrl}#toolbar=0`;

      return (
        <VStack spacing={6} align="stretch" w="full">
          {/* Action Header Card */}
          <Box 
            p={6} 
            bg="rgba(107, 70, 193, 0.05)" 
            backdropFilter="blur(8px)" 
            borderRadius="2xl" 
            border="1px solid" 
            borderColor="purple.100" 
            boxShadow="sm"
          >
            <Flex justify="space-between" align="center" direction={{ base: "column", sm: "row" }} gap={4}>
              <Box>
                <Heading size="md" color="purple.950" mb={1} display="flex" alignItems="center" gap={2}><FileText size={18} /> {selectedSection.title || "Lesson Document"}</Heading>
                <Text fontSize="xs" color="gray.600">Company Compliance Training & Resource Materials</Text>
              </Box>
              <HStack spacing={3}>
                <Button 
                  as="a" 
                  href={baseUrl} 
                  target="_blank" 
                  colorScheme="purple" 
                  size="sm"
                  borderRadius="full"
                  fontWeight="800"
                  leftIcon={<ExternalLink size={14} />}
                >
                  Open in New Tab
                </Button>
                <Button
                  colorScheme="purple"
                  variant="outline"
                  size="sm"
                  borderRadius="full"
                  fontWeight="800"
                  leftIcon={<Download size={14} />}
                  onClick={async () => {
                    try {
                      const resp = await fetch(baseUrl);
                      const blob = await resp.blob();
                      const dlUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
                      const a = document.createElement('a');
                      a.href = dlUrl;
                      a.download = `${(selectedSection.title || 'document').replace(/[^a-z0-9_\-\s]/gi, '_')}.pdf`;
                      document.body.appendChild(a);
                      a.click();
                      a.remove();
                      URL.revokeObjectURL(dlUrl);
                    } catch {
                      window.open(baseUrl, '_blank');
                    }
                  }}
                >
                  Download PDF
                </Button>
              </HStack>
            </Flex>
          </Box>

          <Box h="70vh" borderRadius="2xl" overflow="hidden" border="1px solid" borderColor="gray.200" boxShadow="xl" bg="gray.50">
            <PdfInlineViewer url={baseUrl} title={selectedSection.title} />
          </Box>
        </VStack>
      );
    }

    if (selectedSection.type === 'powerpoint') {
      const baseUrl = selectedSection.content?.startsWith('/')
        ? `${process.env.REACT_APP_API_URL}${selectedSection.content}`
        : selectedSection.content;
      const officeViewerUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(baseUrl || '')}`;

      return (
        <VStack spacing={5} align="stretch" w="full">
          <Box
            p={5}
            bg="rgba(107, 70, 193, 0.05)"
            backdropFilter="blur(8px)"
            borderRadius="2xl"
            border="1px solid"
            borderColor="purple.100"
            boxShadow="sm"
          >
            <Flex justify="space-between" align="center" direction={{ base: "column", sm: "row" }} gap={4}>
              <Box>
                <Heading size="md" color="purple.950" mb={1} display="flex" alignItems="center" gap={2}>
                  <Presentation size={18} /> {selectedSection.title || "PowerPoint Presentation"}
                </Heading>
                <Text fontSize="xs" color="gray.600">Interactive PowerPoint Slide Deck (PPTX)</Text>
              </Box>
              <HStack spacing={3}>
                <Button
                  as="a"
                  href={baseUrl}
                  target="_blank"
                  colorScheme="purple"
                  size="sm"
                  borderRadius="full"
                  fontWeight="800"
                  leftIcon={<ExternalLink size={14} />}
                >
                  Open in New Tab
                </Button>
                <Button
                  colorScheme="purple"
                  variant="outline"
                  size="sm"
                  borderRadius="full"
                  fontWeight="800"
                  leftIcon={<Download size={14} />}
                  onClick={async () => {
                    try {
                      const resp = await fetch(baseUrl);
                      const blob = await resp.blob();
                      const dlUrl = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = dlUrl;
                      a.download = `${(selectedSection.title || 'presentation').replace(/[^a-z0-9_\-\s]/gi, '_')}.pptx`;
                      document.body.appendChild(a);
                      a.click();
                      a.remove();
                      URL.revokeObjectURL(dlUrl);
                    } catch {
                      window.open(baseUrl, '_blank');
                    }
                  }}
                >
                  Download PPTX
                </Button>
              </HStack>
            </Flex>
          </Box>

          <Box h="70vh" borderRadius="2xl" overflow="hidden" border="1px solid" borderColor="gray.200" boxShadow="xl" bg="gray.50">
            <iframe
              src={officeViewerUrl}
              width="100%"
              height="100%"
              title={selectedSection.title || "PowerPoint Presentation"}
              style={{ border: 'none' }}
            />
          </Box>
        </VStack>
      );
    }

    if (selectedSection.type === 'quiz') {
      const attempts = enrollment?.quizAttempts || [];
      const hasPassedQuiz = attempts.some(a => a.passed) || enrollment?.status === 'Completed';
      const bestAttempt = attempts.filter(a => a.passed).sort((a, b) => b.score - a.score)[0];

      return (
        <Box p={6} bg={surfaceBg} borderRadius="2xl" border="1px solid" borderColor={boxBorderColor} boxShadow={contentBoxShadow}>
          <Heading size="md" color={textColor} mb={4} display="flex" alignItems="center" gap={2}>
            <ClipboardList size={18} /> {selectedSection.title}
          </Heading>
          {hasPassedQuiz ? (
            <Box
              p={6}
              borderRadius="2xl"
              bg={attemptPassBg}
              border="1px solid"
              borderColor={attemptPassBorder}
              textAlign="center"
            >
              <VStack spacing={3}>
                <Flex
                  w="48px"
                  h="48px"
                  borderRadius="full"
                  bg="green.500"
                  color="white"
                  align="center"
                  justify="center"
                >
                  <CheckCircle2 size={24} />
                </Flex>
                <Heading size="md" color={attemptPassText}>
                  Final Assessment Completed
                </Heading>
                <Text fontSize="sm" color={subTextColor}>
                  {bestAttempt
                    ? `You passed this assessment with a score of ${bestAttempt.score}%.`
                    : "You have successfully completed the final assessment for this course."}
                </Text>
                <Button
                  mt={2}
                  variant="crmPrimary"
                  borderRadius="xl"
                  leftIcon={<Award size={16} />}
                  onClick={() => {
                    const token = userStore?.token || JSON.parse(localStorage.getItem('user'))?.token;
                    window.open(`${process.env.REACT_APP_API_URL}/api/certificates/${enrollment._id}?token=${token}`, '_blank');
                  }}
                >
                  Download Certificate
                </Button>
              </VStack>
            </Box>
          ) : (
            <Box textAlign="center" py={6}>
              <Text fontSize="sm" color={subTextColor} mb={4}>
                Complete the final certification quiz to finish this course and unlock your certificate.
              </Text>
              <Button
                variant="crmPrimary"
                size="md"
                borderRadius="xl"
                onClick={() => {
                  if (isFinalQuizLocked) {
                    toast({ title: "Quiz Locked", description: "Complete all modules.", status: "warning", duration: 3000 });
                  } else {
                    navigate(`/course/${id}/final-quiz`, {
                      state: {
                        quizContent: selectedSection.content || [],
                        courseTitle: res?.course?.title || ''
                      }
                    });
                  }
                }}
                isDisabled={!enrollment || isFinalQuizLocked}
              >
                {isFinalQuizLocked ? "Complete modules to unlock Quiz" : "Start Final Assessment"}
              </Button>
            </Box>
          )}
          
          {attempts.length > 0 && (
            <Box mt={6} borderTop="1px solid" borderColor={boxBorderColor} pt={4}>
              <Heading size="xs" color={transcriptHeading} mb={3} display="flex" alignItems="center" gap={1.5}>
                <BarChart2 size={14} /> Your Quiz Attempts History
              </Heading>
              <Stack spacing={2}>
                {attempts.map((att, index) => {
                  const dateStr = att.attemptDate ? new Date(att.attemptDate).toLocaleDateString() : 'N/A';
                  const hasDetails = Array.isArray(att.detailedAnswers) && att.detailedAnswers.length > 0;
                  return (
                    <Flex
                      key={index}
                      justify="space-between"
                      align="center"
                      bg={att.passed ? attemptPassBg : attemptFailBg}
                      p={3}
                      borderRadius="lg"
                      border="1px solid"
                      borderColor={att.passed ? attemptPassBorder : attemptFailBorder}
                      cursor={hasDetails ? "pointer" : "default"}
                      _hover={hasDetails ? { opacity: 0.9 } : undefined}
                      onClick={() => {
                        if (!hasDetails) return;
                        setSelectedAttempt({ ...att, attemptNumber: index + 1, dateStr });
                        onAttemptModalOpen();
                      }}
                    >
                      <HStack>
                        <HStack spacing={1.5} fontSize="xs" fontWeight="bold" color={att.passed ? attemptPassText : attemptFailText}>
                          <Text>Attempt #{index + 1}: {att.passed ? "Passed" : "Failed"}</Text>
                          {att.passed ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                        </HStack>
                        <Text fontSize="xs" color={subTextColor}>({dateStr})</Text>
                      </HStack>
                      <HStack spacing={3}>
                        {hasDetails && (
                          <Text fontSize="xs" fontWeight="700" color="purple.500">
                            View Result
                          </Text>
                        )}
                        <Text fontSize="xs" fontWeight="extrabold" color={att.passed ? attemptPassText : attemptFailText}>
                          {att.score}%
                        </Text>
                      </HStack>
                    </Flex>
                  );
                })}
              </Stack>
            </Box>
          )}

          <Modal isOpen={isAttemptModalOpen} onClose={onAttemptModalClose} size="4xl" scrollBehavior="inside">
            <ModalOverlay backdropFilter="blur(4px)" />
            <ModalContent bg="app.bg" borderRadius="2xl">
              <ModalHeader borderBottom="1px solid" borderColor="app.border">
                <Flex justify="space-between" align="center" pr={6} wrap="wrap" gap={2}>
                  <Text fontSize="md" fontWeight="800" color="app.text">
                    Attempt #{selectedAttempt?.attemptNumber} Result ({selectedAttempt?.dateStr})
                  </Text>
                  <Badge colorScheme={selectedAttempt?.passed ? "green" : "red"} px={3} py={1} borderRadius="full">
                    {selectedAttempt?.passed ? "Passed" : "Failed"} — {selectedAttempt?.score}%
                  </Badge>
                </Flex>
              </ModalHeader>
              <ModalCloseButton />
              <ModalBody py={6}>
                <QuizAttemptBreakdown
                  detailedAnswers={selectedAttempt?.detailedAnswers || []}
                  categoryLabel={res?.course?.title || "Final Quiz"}
                />
              </ModalBody>
            </ModalContent>
          </Modal>
        </Box>
      );
    }

    return null;
  };

  if (loading) {
    return (
      <Box h="100vh" display="flex" alignItems="center" justifyContent="center">
        <Spinner size="xl" color="purple.500" thickness="4px" />
      </Box>
    );
  }

  if (error) {
    return (
      <Box>
        <Navbar />
        <Box pt="100px" maxW="600px" mx="auto" textAlign="center">
          <Heading color="red.500">Error</Heading>
          <Text mt={4}>{error}</Text>
          <Button mt={6} colorScheme="purple" borderRadius="xl" onClick={() => getSinglePageData(id)}>Try Again</Button>
        </Box>
      </Box>
    );
  }

  const nonQuizSections = res?.course?.sections?.filter(s => s.type !== 'quiz') || [];
  const completedNonQuizCount = nonQuizSections.filter(s => enrollment?.completedSections?.some(id => id.toString() === s._id.toString())).length;
  const isFinalQuizLocked = !isCreatorOrAdmin && !!enrollment && nonQuizSections.length > 0 && completedNonQuizCount < nonQuizSections.length;

  const hasPassedCourseQuiz = !!(enrollment?.quizAttempts?.some(a => a.passed) || enrollment?.status === 'Completed');
  const allSectionsCount = res?.course?.sections?.length || 0;
  const completedSectionsCount = (res?.course?.sections || []).filter(s =>
    enrollment?.completedSections?.some(sid => sid.toString() === s._id.toString()) ||
    (s.type === 'quiz' && hasPassedCourseQuiz)
  ).length;
  const actualProgress = enrollment?.progress || (allSectionsCount > 0 ? Math.round((completedSectionsCount / allSectionsCount) * 100) : 0);
  const sectionsList = res?.course?.sections || [];
  const activeSectionIndex = selectedSection ? sectionsList.findIndex(s => s._id === selectedSection._id) : -1;

  const canAccessSection = (sec) => {
    if (!sec) return false;
    const locked = (!isCreatorOrAdmin && res?.course?.isLocked) || (sec.type === 'quiz' && isFinalQuizLocked);
    return (enrollment && !locked) || isCreatorOrAdmin;
  };

  return (
    <Box minH="100vh" w="full" pt={1} pb={12}>
      <BackButton mb={4} />
      {/* TOP COURSE HEADER BAR */}
      <Box w="full" mb={5}>
        <Box
          bg={surfaceBg}
          border="1px solid"
          borderColor={boxBorderColor}
          borderRadius="2xl"
          p={{ base: 4, md: 5 }}
          boxShadow="sm"
        >
          <Flex justify="space-between" align={{ base: "flex-start", lg: "center" }} direction={{ base: "column", lg: "row" }} gap={4}>
            <Box minW={0} flex={1}>
              <HStack spacing={2} mb={2} wrap="wrap">
                {res?.course?.category && (
                  <Badge colorScheme="purple" variant="subtle" px={2.5} py={0.5} borderRadius="full" fontSize="11px" fontWeight="700" textTransform="uppercase" letterSpacing="0.5px">
                    {res.course.category}
                  </Badge>
                )}
                <Badge colorScheme="gray" variant="subtle" px={2.5} py={0.5} borderRadius="full" fontSize="11px" fontWeight="600" display="inline-flex" alignItems="center" gap={1}>
                  <Layers size={11} /> {allSectionsCount} {allSectionsCount === 1 ? "Module" : "Modules"}
                </Badge>
                <HStack spacing={1} fontSize="xs" color={subTextColor} ml={1}>
                  <Calendar size={12} />
                  <Text>Published {convertDateFormat(res?.course?.createdAt)}</Text>
                </HStack>
              </HStack>

              <Heading size={{ base: "lg", md: "xl" }} color={textColor} fontWeight="800" letterSpacing="-0.5px" noOfLines={2}>
                {res?.course?.title}
              </Heading>
            </Box>

            <HStack spacing={3} flexShrink={0} wrap="wrap">
              {enrollment && (
                <Box
                  bg={subtleSurfaceBg}
                  border="1px solid"
                  borderColor={boxBorderColor}
                  borderRadius="xl"
                  px={4}
                  py={2}
                  minW="190px"
                >
                  <Flex justify="space-between" align="center" mb={1.5}>
                    <Text fontSize="11px" fontWeight="700" color={subTextColor} textTransform="uppercase" letterSpacing="0.5px">
                      Course Progress
                    </Text>
                    <Text fontSize="xs" fontWeight="800" color={actualProgress === 100 ? "green.500" : "purple.500"}>
                      {actualProgress}%
                    </Text>
                  </Flex>
                  <Progress
                    value={actualProgress}
                    size="xs"
                    colorScheme={actualProgress === 100 ? "green" : "purple"}
                    borderRadius="full"
                  />
                </Box>
              )}

              {res?.course?.allowComments !== false && (
                <Button
                  onClick={onAiOpen}
                  bgGradient="linear(to-r, purple.600, blue.600)"
                  color="white"
                  _hover={{ bgGradient: "linear(to-r, purple.700, blue.700)", transform: "translateY(-1px)" }}
                  borderRadius="xl"
                  size="md"
                  px={5}
                  fontWeight="700"
                  boxShadow="sm"
                  leftIcon={<MessageSquare size={15} />}
                >
                  Discussion & FAQs
                </Button>
              )}

              {!enrollment && !isCreatorOrAdmin && (
                <Button
                  colorScheme="purple"
                  variant="solid"
                  borderRadius="xl"
                  size="md"
                  px={6}
                  fontWeight="700"
                  onClick={handleEnroll}
                  isLoading={loading}
                >
                  Enroll Now
                </Button>
              )}
            </HStack>
          </Flex>
        </Box>
      </Box>

      {/* 2-COLUMN STUDIO GRID */}
      <Grid
        w="full"
        templateColumns={{ base: "1fr", xl: "minmax(0, 1fr) 340px" }}
        gap={5}
        alignItems="start"
      >
        {/* LEFT COLUMN: Media Stage & Course Overview */}
        <Box minW={0} display="flex" flexDirection="column" gap={6}>
          
          {/* Media Stage Card */}
          <Box
            display={(!selectedSection && enrollment) ? "none" : "block"}
            bg={surfaceBg}
            border="1px solid"
            borderColor={boxBorderColor}
            borderRadius="2xl"
            overflow="hidden"
            boxShadow="md"
          >
            {/* Active Module Bar */}
            {selectedSection && (
              <Flex
                px={{ base: 4, md: 6 }}
                py={3.5}
                borderBottom="1px solid"
                borderColor={boxBorderColor}
                bg={subtleSurfaceBg}
                justify="space-between"
                align="center"
                gap={3}
                wrap="wrap"
              >
                <HStack spacing={3} minW={0} flex={1}>
                  <Badge colorScheme="purple" variant="solid" borderRadius="md" px={2} py={0.5} fontSize="11px" fontWeight="700">
                    Module {activeSectionIndex + 1} of {allSectionsCount}
                  </Badge>
                  <Text fontWeight="700" fontSize="sm" color={textColor} isTruncated>
                    {selectedSection.title}
                  </Text>
                </HStack>

                <HStack spacing={2} flexShrink={0}>
                  {selectedSection.type === 'video' && Boolean(selectedSection.transcript && selectedSection.transcript.trim()) && (
                    <Button
                      size="xs"
                      variant={showTranscript ? "solid" : "outline"}
                      colorScheme="purple"
                      borderRadius="lg"
                      leftIcon={<Mic size={13} />}
                      onClick={toggleTranscript}
                    >
                      {showTranscript ? "Hide Transcript" : "Show Transcript"}
                    </Button>
                  )}
                  <Button
                    size="xs"
                    variant="outline"
                    borderRadius="lg"
                    leftIcon={<ChevronLeft size={14} />}
                    isDisabled={activeSectionIndex <= 0}
                    onClick={() => {
                      const prevSec = sectionsList[activeSectionIndex - 1];
                      if (canAccessSection(prevSec)) setSelectedSection(prevSec);
                    }}
                  >
                    Prev
                  </Button>
                  <Button
                    size="xs"
                    variant="outline"
                    borderRadius="lg"
                    rightIcon={<ChevronRight size={14} />}
                    isDisabled={activeSectionIndex < 0 || activeSectionIndex >= sectionsList.length - 1}
                    onClick={() => {
                      const nextSec = sectionsList[activeSectionIndex + 1];
                      if (canAccessSection(nextSec)) {
                        setSelectedSection(nextSec);
                      } else if (nextSec?.type === 'quiz' && isFinalQuizLocked) {
                        toast({ title: "Quiz Locked", description: "Complete all other modules first.", status: "warning", duration: 3000 });
                      }
                    }}
                  >
                    Next
                  </Button>
                </HStack>
              </Flex>
            )}

            <Box p={selectedSection?.type === 'video' ? 0 : { base: 3, md: 5 }} bg={selectedSection?.type === 'video' ? "#0B0F19" : "transparent"}>
              {renderContent()}
            </Box>
          </Box>

          {/* Course Overview & Instructor Card */}
          <Box
            bg={surfaceBg}
            border="1px solid"
            borderColor={boxBorderColor}
            borderRadius="2xl"
            p={{ base: 5, md: 6 }}
            boxShadow="sm"
          >
            <Flex align="center" justify="space-between" wrap="wrap" gap={4} pb={5} borderBottom="1px solid" borderColor={boxBorderColor}>
              <Flex align="center" gap={3.5}>
                <Box w="48px" h="48px" borderRadius="full" overflow="hidden" border="2px solid" borderColor="purple.500" flexShrink={0}>
                  <img src={`https://ui-avatars.com/api/?name=${res?.course?.teacher || 'Teacher'}&background=6B46C1&color=fff`} alt={res?.course?.teacher} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </Box>
                <Box>
                  <Text fontSize="xs" fontWeight="700" color="purple.500" textTransform="uppercase" letterSpacing="0.5px">
                    Course Instructor
                  </Text>
                  <Heading size="sm" color={textColor} mt={0.5}>{res?.course?.teacher}</Heading>
                  <Text fontSize="xs" color={subTextColor}>{res?.course?.category} Instructor</Text>
                </Box>
              </Flex>

              <HStack spacing={3} fontSize="xs" color={subTextColor}>
                <HStack spacing={1.5} bg={subtleSurfaceBg} px={3} py={1.5} borderRadius="lg" border="1px solid" borderColor={boxBorderColor}>
                  <Calendar size={13} />
                  <Text fontWeight="600">Published: {convertDateFormat(res?.course?.createdAt)}</Text>
                </HStack>
                <HStack spacing={1.5} bg={subtleSurfaceBg} px={3} py={1.5} borderRadius="lg" border="1px solid" borderColor={boxBorderColor}>
                  <BookOpen size={13} />
                  <Text fontWeight="600">{allSectionsCount} Modules</Text>
                </HStack>
              </HStack>
            </Flex>

            <Box pt={5}>
              <Text fontSize="xs" fontWeight="800" color={subTextColor} textTransform="uppercase" letterSpacing="0.6px" mb={2}>
                About This Course
              </Text>
              <Text fontSize="sm" color={textColor} lineHeight="1.8" whiteSpace="pre-wrap">
                {res?.course?.description || "No course description provided."}
              </Text>
            </Box>
          </Box>
        </Box>

        {/* RIGHT COLUMN: Sticky Curriculum Sidebar & Discussion Drawer */}
        <Box position={{ xl: "sticky" }} top="88px" display="flex" flexDirection="column" gap={6}>
          
          {/* Discussion Drawer */}
          <Drawer isOpen={isAiOpen} placement="right" onClose={onAiClose} size="md">
            <DrawerOverlay backdropFilter="blur(4px)" />
            <DrawerContent bg={pageBg}>
              <DrawerCloseButton />
              <DrawerHeader borderBottomWidth="1px" borderColor={boxBorderColor} color={textColor} display="flex" alignItems="center" gap={2}>
                <MessageSquare size={18} /> Live Discussion & FAQs
              </DrawerHeader>
              <DrawerBody p={0} display="flex" flexDirection="column">
                <Flex direction="column" h="100%" bg={chatBgColor} overflow="hidden">
                  <Flex p={4} align="center" justify="space-between" borderBottom="1px solid" borderColor={boxBorderColor}>
                    <HStack>
                      <Box w={2} h={2} bg="green.400" borderRadius="full" />
                      <Heading size="sm" m={0} color={textColor}>Live Discussion</Heading>
                    </HStack>
                    <Text fontSize="xs" color={subTextColor}>{res?.course?.qaThreads?.length || 0} messages</Text>
                  </Flex>

                  <Box flex={1} p={4} overflowY="auto" sx={{ '&::-webkit-scrollbar': { width: '0px' } }}>
                    <VStack spacing={4} align="stretch">
                      {res?.course?.qaThreads?.length === 0 && (
                        <Text fontSize="xs" color={subTextColor} textAlign="center">No messages yet. Start the discussion!</Text>
                      )}

                      {res?.course?.qaThreads?.map((msg, idx) => {
                        const isExpanded = !!expandedReplies[msg._id];
                        const replyCount = msg.replies?.length || 0;
                        return (
                          <VStack key={msg._id || idx} align="stretch" spacing={2} borderBottom="1px solid" borderColor={boxBorderColor} pb={3}>
                            <Flex justify="flex-start" gap={3}>
                              <Box w={8} h={8} borderRadius="full" overflow="hidden" flexShrink={0}>
                                <img src={msg.isAiResponse ? "https://ui-avatars.com/api/?name=AI+Tutor&background=6B46C1&color=fff" : `https://ui-avatars.com/api/?name=${msg.userName}&background=random`} alt="Avatar" />
                              </Box>
                              <Box flex={1}>
                                <Text fontSize="xs" color={textColor} fontWeight="bold" mb={0.5} display="flex" alignItems="center" gap={1}>
                                  {msg.isAiResponse ? <><Bot size={13} /> AI Tutor</> : msg.userName}
                                </Text>
                                <Box fontSize="sm" color={subTextColor} lineHeight="1.5" dangerouslySetInnerHTML={{ __html: msg.message }} />
                                
                                <HStack spacing={4} mt={2} fontSize="xs" color="purple.400">
                                  {!msg.isAiResponse && (
                                    <HStack spacing={1} cursor="pointer" fontWeight="bold" onClick={() => setReplyingToId(msg._id)}>
                                      <CornerDownRight size={12} />
                                      <Text>Reply</Text>
                                    </HStack>
                                  )}
                                  {replyCount > 0 && (
                                    <Text cursor="pointer" fontWeight="bold" onClick={() => setExpandedReplies(prev => ({ ...prev, [msg._id]: !isExpanded }))}>
                                      {isExpanded ? `▲ Hide replies` : `▼ Show replies (${replyCount})`}
                                    </Text>
                                  )}
                                </HStack>
                              </Box>
                            </Flex>

                            {replyingToId === msg._id && (
                              <Box ml={11} mt={1} p={2} bg={chatInputBg} borderRadius="md">
                                <HStack>
                                  <Input 
                                    value={replyInput}
                                    onChange={(e) => setReplyInput(e.target.value)}
                                    placeholder="Write a reply..."
                                    size="xs"
                                    variant="unstyled"
                                    color={textColor}
                                    autoFocus
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleSendReply(msg._id);
                                      } else if (e.key === 'Escape') {
                                        setReplyingToId(null);
                                      }
                                    }}
                                  />
                                  <IconButton 
                                    icon={<Icon as={FaPlayCircle} w={4} h={4} />} 
                                    colorScheme="purple" 
                                    variant="ghost" 
                                    size="xs"
                                    isRound 
                                    onClick={() => handleSendReply(msg._id)}
                                    isDisabled={!replyInput.trim()}
                                    aria-label="Send reply"
                                    isLoading={isAiLoading}
                                  />
                                  <Button size="xs" variant="ghost" onClick={() => setReplyingToId(null)}>Cancel</Button>
                                </HStack>
                              </Box>
                            )}

                            {isExpanded && replyCount > 0 && (
                              <VStack align="stretch" spacing={3} ml={10} pl={3} borderLeft="2px solid" borderColor="purple.200" mt={2}>
                                {msg.replies.map((reply, ridx) => (
                                  <Flex key={reply._id || ridx} justify="flex-start" gap={2}>
                                    <Box w={6} h={6} borderRadius="full" overflow="hidden" flexShrink={0}>
                                      <img src={reply.isAiResponse ? "https://ui-avatars.com/api/?name=AI+Tutor&background=6B46C1&color=fff" : `https://ui-avatars.com/api/?name=${reply.userName}&background=random`} alt="Avatar" />
                                    </Box>
                                    <Box>
                                      <Text fontSize="xs" color={textColor} fontWeight="bold" mb={0.5} display="flex" alignItems="center" gap={1}>
                                        {reply.isAiResponse ? <><Bot size={13} /> AI Tutor</> : reply.userName}
                                      </Text>
                                      <Box fontSize="xs" color={subTextColor} lineHeight="1.4" dangerouslySetInnerHTML={{ __html: reply.message }} />
                                    </Box>
                                  </Flex>
                                ))}
                              </VStack>
                            )}
                          </VStack>
                        );
                      })}

                      {isAiLoading && (
                        <Flex justify="flex-start" gap={3}>
                          <Box w={8} h={8} borderRadius="full" bg="purple.500" display="flex" alignItems="center" justifyContent="center" flexShrink={0}>
                            <Icon as={FaBrain} color="white" w={4} h={4} />
                          </Box>
                          <Box>
                            <Text fontSize="xs" color={textColor} fontWeight="bold" mb={0.5} display="flex" alignItems="center" gap={1}><Bot size={13} /> AI Tutor</Text>
                            <HStack spacing={1} mt={1}>
                              <Box w="6px" h="6px" bg="purple.400" borderRadius="full" className="pulse-animation" style={{ animationDelay: '0s' }} />
                              <Box w="6px" h="6px" bg="purple.400" borderRadius="full" className="pulse-animation" style={{ animationDelay: '0.2s' }} />
                              <Box w="6px" h="6px" bg="purple.400" borderRadius="full" className="pulse-animation" style={{ animationDelay: '0.4s' }} />
                            </HStack>
                          </Box>
                        </Flex>
                      )}
                    </VStack>
                  </Box>

                  <Box p={4} borderTop="1px solid" borderColor={boxBorderColor}>
                    <HStack mb={2}>
                      <label style={{ display: 'flex', alignItems: 'center', fontSize: '11px', color: askAiTextColor, cursor: 'pointer', fontWeight: '600' }}>
                        <input type="checkbox" checked={askAi} onChange={(e) => setAskAi(e.target.checked)} style={{ marginRight: '6px' }} />
                        Ask AI Tutor to reply
                      </label>
                    </HStack>
                    <HStack bg={chatInputBg} borderRadius="full" p={1} pl={4}>
                      <Input 
                        value={aiInput}
                        onChange={(e) => setAiInput(e.target.value)}
                        placeholder="Write your message..."
                        size="sm"
                        variant="unstyled"
                        color={textColor}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSendAi();
                          }
                        }}
                      />
                      <IconButton 
                        icon={<Icon as={FaPlayCircle} w={5} h={5} />} 
                        colorScheme="purple" 
                        variant="ghost" 
                        isRound 
                        isLoading={isAiLoading}
                        onClick={() => handleSendAi()}
                        isDisabled={!aiInput.trim()}
                        aria-label="Send"
                      />
                    </HStack>
                  </Box>
                </Flex>
              </DrawerBody>
            </DrawerContent>
          </Drawer>

          {/* Structured Curriculum Sidebar Card */}
          <Box
            bg={surfaceBg}
            border="1px solid"
            borderColor={boxBorderColor}
            borderRadius="2xl"
            boxShadow="sm"
            overflow="hidden"
          >
            <Box p={5} borderBottom="1px solid" borderColor={boxBorderColor} bg={subtleSurfaceBg}>
              <Flex justify="space-between" align="center" mb={2}>
                <Heading size="sm" color={textColor} fontWeight="800">Course Curriculum</Heading>
                <Badge colorScheme={actualProgress === 100 ? "green" : "purple"} variant="subtle" borderRadius="full" px={2.5} py={0.5} fontSize="11px" fontWeight="700">
                  {completedSectionsCount}/{allSectionsCount} Done
                </Badge>
              </Flex>
              <Progress
                value={actualProgress}
                size="xs"
                colorScheme={actualProgress === 100 ? "green" : "purple"}
                borderRadius="full"
              />
            </Box>

            <Stack spacing={1.5} p={3} maxH={{ base: "320px", xl: "460px" }} overflowY="auto">
              {res?.course?.sections?.map((section, index) => {
                const isCompleted =
                  enrollment?.completedSections?.some(id => id.toString() === section._id.toString()) ||
                  (section.type === 'quiz' && hasPassedCourseQuiz);
                const isThisSectionLocked = (!isCreatorOrAdmin && res?.course?.isLocked) || (section.type === 'quiz' && isFinalQuizLocked);
                const isActive = selectedSection?._id === section._id;

                return (
                  <Flex 
                    key={section._id || index} 
                    p={3}
                    borderRadius="xl"
                    cursor={((enrollment && !isThisSectionLocked) || isCreatorOrAdmin) ? "pointer" : "not-allowed"}
                    bg={isActive ? playlistActiveBg : "transparent"}
                    _hover={((enrollment && !isThisSectionLocked) || isCreatorOrAdmin) ? { bg: isActive ? playlistActiveBg : playlistHoverBg } : {}}
                    transition="all 0.15s ease"
                    align="center" 
                    gap={3}
                    border="1px solid"
                    borderColor={isActive ? "purple.400" : "transparent"}
                    onClick={() => {
                      if (((enrollment && !isThisSectionLocked) || isCreatorOrAdmin)) {
                        setSelectedSection(section);
                      } else if (isThisSectionLocked && section.type === 'quiz') {
                        toast({ title: "Quiz Locked", description: "You must complete all other videos and documents first.", status: "warning", duration: 3000 });
                      }
                    }}
                  >
                    <Flex
                      w="36px" h="36px" 
                      borderRadius="lg" 
                      bg={isThisSectionLocked ? lockedBgColor : (isCompleted ? "green.500" : (isActive ? "purple.600" : defaultIconBg))}
                      color={isThisSectionLocked ? subTextColor : (isCompleted || isActive ? "white" : defaultIconColor)}
                      align="center"
                      justify="center"
                      flexShrink={0}
                    >
                      {isThisSectionLocked ? (
                        <Icon as={FaLock} w={3.5} h={3.5} />
                      ) : isCompleted ? (
                        <CheckCircle2 size={16} />
                      ) : section.type === 'video' ? (
                        <Play size={15} />
                      ) : section.type === 'quiz' ? (
                        <ClipboardList size={15} />
                      ) : section.type === 'powerpoint' ? (
                        <Presentation size={15} />
                      ) : (
                        <FileText size={15} />
                      )}
                    </Flex>
                    <Box flex={1} minW={0}>
                      <HStack spacing={1.5} mb={0.5}>
                        <Text fontSize="10px" fontWeight="800" color={isActive ? "purple.500" : subTextColor} textTransform="uppercase">
                          {String(index + 1).padStart(2, '0')} · {capitalizeFirstLetter(section.type)}
                        </Text>
                      </HStack>
                      <Text 
                        fontWeight={isActive ? "700" : "600"} 
                        fontSize="sm"
                        isTruncated
                        color={isThisSectionLocked ? subTextColor : textColor}
                      >
                        {section.title}
                      </Text>
                    </Box>
                    {(() => {
                      if (section.type === 'documentation' || section.type === 'powerpoint') {
                        const pct = isCompleted ? 100 : 0;
                        return (
                          <Badge
                            colorScheme={isCompleted ? "green" : "gray"}
                            variant="subtle"
                            borderRadius="full"
                            px={2}
                            py={0.5}
                            fontSize="10px"
                            fontWeight="700"
                            flexShrink={0}
                          >
                            {pct}%
                          </Badge>
                        );
                      }
                      if (section.type === 'video') {
                        const vp = enrollment?.videoPositions?.find(
                          v => v.sectionId?.toString() === section._id?.toString()
                        );
                        const totalSec = Math.round(vp?.duration || 0);
                        const watchedSec = Math.round(vp?.position || 0);
                        let pct = 0;
                        if (isCompleted) {
                          pct = 100;
                        } else if (totalSec > 0) {
                          pct = Math.min(99, Math.round((watchedSec / totalSec) * 100));
                        }
                        return (
                          <Badge
                            colorScheme={isCompleted ? "green" : (pct > 0 ? "purple" : "gray")}
                            variant="subtle"
                            borderRadius="full"
                            px={2}
                            py={0.5}
                            fontSize="10px"
                            fontWeight="700"
                            flexShrink={0}
                          >
                            {pct}%
                          </Badge>
                        );
                      }
                      return null;
                    })()}
                  </Flex>
                );
              })}
            </Stack>

            {/* Quiz / Certificate Footer Action */}
            <Box p={4} borderTop="1px solid" borderColor={boxBorderColor} bg={subtleSurfaceBg}>
              {enrollment?.status === 'Completed' ? (
                <Button w="full" colorScheme="green" borderRadius="xl" size="md" fontWeight="700" leftIcon={<Award size={16} />} onClick={() => {
                  const token = userStore?.token || JSON.parse(localStorage.getItem('user'))?.token;
                  window.open(`${process.env.REACT_APP_API_URL}/api/certificates/${enrollment._id}?token=${token}`, '_blank');
                }}>
                  Download Certificate
                </Button>
              ) : (
                <VStack spacing={2} w="full">
                  {!res?.course?.sections?.find(s => s.type === 'quiz') ? (
                    <Button colorScheme="purple" variant="outline" w="full" size="md" borderRadius="xl" fontWeight="700" isDisabled={!enrollment || isGeneratingQuiz} isLoading={isGeneratingQuiz} onClick={handleGenerateQuiz}>
                      {enrollment ? "Generate Final Assessment" : "Enroll to access Quiz"}
                    </Button>
                  ) : (
                    <Button bgGradient="linear(to-r, purple.600, blue.600)" color="white" _hover={{ bgGradient: "linear(to-r, purple.700, blue.700)" }} w="full" size="md" borderRadius="xl" fontWeight="700" isDisabled={!enrollment || isFinalQuizLocked} onClick={() => {
                      if (isFinalQuizLocked) toast({ title: "Quiz Locked", description: "Complete all modules.", status: "warning", duration: 3000 });
                      else {
                        const quizSection = res?.course?.sections?.find(s => s.type === 'quiz');
                        navigate(`/course/${id}/final-quiz`, {
                          state: {
                            quizContent: quizSection?.content || [],
                            courseTitle: res?.course?.title || ''
                          }
                        });
                      }
                    }}>
                      {isFinalQuizLocked ? "Complete modules to unlock Quiz" : "Take Final Quiz"}
                    </Button>
                  )}
                </VStack>
              )}
            </Box>
          </Box>

        </Box>
      </Grid>

      {/* Horizontal Recommended Courses */}
      {recommendedCourses && recommendedCourses.length > 0 && (
        <Box maxW="1600px" mx="auto" px={{ base: 4, md: 8, xl: 12 }} mt={16}>
          <Heading size="md" mb={6} color={textColor}>Recommended Courses</Heading>
          <Flex 
            gap={6} 
            overflowX="auto" 
            pb={4} 
            sx={{ '&::-webkit-scrollbar': { display: 'none' }, msOverflowStyle: 'none', scrollbarWidth: 'none' }}
          >
            {recommendedCourses.map((c, i) => (
              <Box 
                key={i} 
                w={{ base: "280px", md: "320px" }}
                minW={{ base: "280px", md: "320px" }}
                maxW={{ base: "280px", md: "320px" }}
                flexShrink={0}
                cursor="pointer" 
                onClick={() => navigate(`/course/${c._id}`)}
                role="group"
              >
                <Box w="100%" h="180px" borderRadius="2xl" overflow="hidden" position="relative" mb={3}>
                  {c.thumbnail || c.img ? (
                    <img src={c.thumbnail || c.img} alt={c.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform 0.3s' }} className="course-image" />
                  ) : (
                    <Flex 
                      w="full" h="full" 
                      background="linear-gradient(135deg, #2563eb 0%, #0ea5e9 100%)" 
                      position="relative" align="center" justify="center" p={4} textAlign="center"
                    >
                      <Box position="absolute" top={0} left={0} right={0} bottom={0} bgImage="url('/logo-2.png')" bgSize="50%" bgRepeat="no-repeat" bgPos="center" opacity={0.15} zIndex={0} style={{ mixBlendMode: 'overlay' }} />
                      <Text fontFamily="Outfit" fontSize="sm" fontWeight="800" color="white" lineHeight="1.2" position="relative" zIndex={1}>{c.title}</Text>
                    </Flex>
                  )}
                  <Box position="absolute" top={0} left={0} w="full" h="full" bg="blackAlpha.200" transition="all 0.3s" _groupHover={{ bg: "transparent" }} />
                  {c.isInviteOnly && (
                    <Badge position="absolute" top={3} right={3} colorScheme="red" borderRadius="md" px={2}>Invite Only</Badge>
                  )}
                </Box>
                <Heading size="sm" noOfLines={2} color={textColor} mb={1}>{c.title}</Heading>
                <Text fontSize="xs" color={subTextColor}>{c.teacher}</Text>
              </Box>
            ))}
          </Flex>
        </Box>
      )}

      {showQuiz && (
        <Box position="fixed" top={0} left={0} w="100vw" h="100vh" bg={pageBg} zIndex={2000} p={10} overflowY="auto">
          <Button position="absolute" top={5} right={5} colorScheme="red" variant="outline" borderRadius="xl" onClick={() => setShowQuiz(false)}>Close</Button>
          <Quiz 
            courseId={id} 
            quizContent={res?.course?.sections?.find(s => s.type === 'quiz')?.content || []} 
            onComplete={() => {
              setShowQuiz(false);
              getSinglePageData(id);
            }}
            onClose={() => setShowQuiz(false)}
          />
        </Box>
      )}

      {/* Payment removed for Corporate LMS */}



      {/* PREMIUM GLASSMORPHIC OTP VERIFICATION MODAL */}
      <Modal isOpen={isOtpOpen} onClose={onOtpClose} isCentered motionPreset="slideInBottom">
        <ModalOverlay backdropFilter="blur(16px)" bg="blackAlpha.600" />
        <ModalContent 
          borderRadius="3xl" 
          overflow="hidden" 
          boxShadow="0 25px 50px -12px rgba(0, 0, 0, 0.5)" 
          border="1px solid" 
          borderColor="whiteAlpha.300"
          bg="rgba(255, 255, 255, 0.85)"
          maxW="md"
          p={4}
        >
          <ModalHeader textAlign="center" pt={8} pb={0}>
            <VStack spacing={4}>
              <Box 
                w={14} 
                h={14} 
                borderRadius="2xl" 
                bg="linear-gradient(135deg, #6B46C1 0%, #4D2DB7 100%)" 
                display="flex" 
                alignItems="center" 
                justifyContent="center"
                boxShadow="0 10px 20px -5px rgba(107, 70, 193, 0.4)"
              >
                <Icon as={FaLock} color="white" w={6} h={6} />
              </Box>
              <VStack spacing={1}>
                <Heading size="md" fontWeight="800" color="gray.800">Unlock Course Access</Heading>
                <Text fontSize="xs" color="gray.500" fontWeight="600">Enterprise Invite Verification</Text>
              </VStack>
            </VStack>
          </ModalHeader>
          <ModalCloseButton color="gray.400" borderRadius="full" top={6} right={6} />
          
          <ModalBody py={6} px={8}>
            <VStack spacing={6}>
              <Text fontSize="sm" color="gray.600" textAlign="center" lineHeight="1.6">
                This course is invite-only. Please enter the secure <strong>6-digit passcode (OTP)</strong> dispatched to your ERAM Group corporate mailbox.
              </Text>
              
              <FormControl isInvalid={!!otpError}>
                <Input 
                  placeholder="000000" 
                  value={otpInput}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9]/g, '');
                    if (val.length <= 6) setOtpInput(val);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleOtpSubmit();
                  }}
                  textAlign="center"
                  fontSize="2xl"
                  fontWeight="800"
                  letterSpacing="8px"
                  h="60px"
                  bg="white"
                  borderRadius="2xl"
                  border="2px solid"
                  borderColor="gray.200"
                  boxShadow="inner"
                  _focus={{ borderColor: "purple.500", boxShadow: "0 0 0 1px #6B46C1" }}
                />
                {otpError && (
                  <HStack fontSize="xs" fontWeight="700" color="red.500" mt={2} justify="center" spacing={1}>
                    <AlertTriangle size={14} />
                    <Text>{otpError}</Text>
                  </HStack>
                )}
              </FormControl>
            </VStack>
          </ModalBody>

          <ModalFooter pb={8} px={8} pt={0} justifyContent="center" gap={3}>
            <Button 
              variant="ghost" 
              onClick={onOtpClose} 
              borderRadius="xl" 
              h="50px" 
              px={6}
              fontSize="sm" 
              fontWeight="700" 
              color="gray.500"
            >
              Cancel
            </Button>
            <Button 
              className="premium-gradient hover-lift" 
              color="white" 
              h="50px" 
              px={8}
              fontSize="sm"
              fontWeight="700"
              borderRadius="xl"
              onClick={handleOtpSubmit}
              isLoading={isOtpSubmitting}
              loadingText="Verifying..."
            >
              Verify & Unlock
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Box>
  );
}
