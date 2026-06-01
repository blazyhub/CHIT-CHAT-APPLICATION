import { useEffect, useRef, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router'
import useAuthUser from '../hooks/useAuthUser'
import { useQuery } from '@tanstack/react-query'
import { getStreamToken } from '../lib/api'
import { StreamChat } from 'stream-chat'
import toast from 'react-hot-toast'
import { ArrowLeftIcon, SendIcon, VideoIcon, Loader2Icon } from 'lucide-react'
import ChatLoader from '../components/ChatLoader.jsx'

const STREAM_API_KEY = import.meta.env.VITE_STREAM_API_KEY

// Safe channel ID — sorts user IDs and hashes to stay under Stream's 64-char limit
const cyrb53 = (str, seed = 0) => {
  let h1 = 0xdeadbeef ^ seed,
    h2 = 0x41c6ce57 ^ seed
  for (let i = 0, ch; i < str.length; i++) {
    ch = str.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334903)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507)
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507)
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16)
}

const getChannelId = (id1, id2) => {
  const sorted = [id1, id2].sort().join('-')
  return `chan_${cyrb53(sorted)}`
}

const formatTime = (dateStr) => {
  const d = new Date(dateStr)
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

const ChatPage = () => {
  const { id: targetUserId } = useParams()
  const navigate = useNavigate()
  const { authUser } = useAuthUser()

  const [chatClient, setChatClient] = useState(null)
  const [channel, setChannel] = useState(null)
  const [messages, setMessages] = useState([])
  const [inputText, setInputText] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [targetUser, setTargetUser] = useState(null)

  const messagesEndRef = useRef(null)
  const clientRef = useRef(null)

  const { data: tokenData } = useQuery({
    queryKey: ['streamToken'],
    queryFn: getStreamToken,
    enabled: !!authUser,
  })

  useEffect(() => {
    const initChat = async () => {
      if (!tokenData?.token || !authUser) return

      try {
        // Disconnect any existing connection to avoid singleton conflicts
        const existing = StreamChat.getInstance(STREAM_API_KEY)
        if (existing.userID && existing.userID !== authUser._id) {
          await existing.disconnectUser()
        }

        const client = StreamChat.getInstance(STREAM_API_KEY)

        // Only call connectUser if not already connected as this user
        if (!client.userID) {
          await client.connectUser(
            {
              id: authUser._id,
              name: authUser.fullName,
              image: authUser.profilePic,
            },
            tokenData.token
          )
        }

        clientRef.current = client

        const channelId = getChannelId(authUser._id, targetUserId)
        const currChannel = client.channel('messaging', channelId, {
          members: [authUser._id, targetUserId],
        })

        const result = await currChannel.watch()

        // Extract target user info from members
        const otherMember = Object.values(result.members || {}).find(
          (m) => m.user_id !== authUser._id
        )
        if (otherMember?.user) {
          setTargetUser(otherMember.user)
        }

        // Load existing messages
        setMessages(result.messages || [])
        setChannel(currChannel)
        setChatClient(client)

        // Listen for new messages in real-time
        currChannel.on('message.new', (event) => {
          setMessages((prev) => {
            // avoid duplicates
            if (prev.find((m) => m.id === event.message.id)) return prev
            return [...prev, event.message]
          })
        })
      } catch (error) {
        console.error('Error initializing chat:', error)
        toast.error('Could not connect to chat. Please try again.')
      } finally {
        setLoading(false)
      }
    }

    initChat()

    // Cleanup: stop watching channel and disconnect user on unmount
    return () => {
      const cleanup = async () => {
        if (clientRef.current) {
          try {
            await clientRef.current.disconnectUser()
          } catch (_) {}
          clientRef.current = null
        }
      }
      cleanup()
    }
  }, [tokenData, authUser, targetUserId])

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = useCallback(
    async (e) => {
      e?.preventDefault()
      const text = inputText.trim()
      if (!text || !channel || sending) return
      setSending(true)
      try {
        await channel.sendMessage({ text })
        setInputText('')
      } catch (err) {
        toast.error('Failed to send message. Please try again.')
      } finally {
        setSending(false)
      }
    },
    [channel, inputText, sending]
  )

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleVideoCall = async () => {
    if (!channel) return
    const callUrl = `${window.location.origin}/call/${channel.id}`
    try {
      await channel.sendMessage({
        text: `📹 I've started a video call! Join here: ${callUrl}`,
      })
      toast.success('Video call link sent!')
    } catch {
      toast.error('Could not send the call link.')
    }
  }

  if (loading) return <ChatLoader />

  if (!chatClient || !channel) {
    return (
      <div className="h-[93vh] flex flex-col items-center justify-center gap-4">
        <p className="text-lg font-semibold opacity-70">Could not load chat.</p>
        <button className="btn btn-primary btn-sm" onClick={() => navigate(-1)}>
          Go Back
        </button>
      </div>
    )
  }

  return (
    <div className="h-[93vh] flex flex-col bg-base-100">
      {/* ─── Header ─── */}
      <div className="flex items-center gap-3 px-4 py-3 border-b bg-base-200 shadow-sm">
        <button
          onClick={() => navigate(-1)}
          className="btn btn-ghost btn-sm btn-circle"
        >
          <ArrowLeftIcon className="size-5" />
        </button>

        {targetUser?.image && (
          <div className="avatar size-10 rounded-full ring-2 ring-primary ring-offset-1 overflow-hidden">
            <img
              src={targetUser.image}
              alt={targetUser.name}
              className="object-cover w-full h-full"
            />
          </div>
        )}

        <div className="flex-1 min-w-0">
          <h2 className="font-semibold text-base truncate">
            {targetUser?.name || 'Chat'}
          </h2>
          <p className="text-xs opacity-50">Online</p>
        </div>

        <button
          onClick={handleVideoCall}
          className="btn btn-success btn-sm gap-2 text-white"
        >
          <VideoIcon className="size-4" />
          <span className="hidden sm:inline">Video Call</span>
        </button>
      </div>

      {/* ─── Messages ─── */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 chat-messages-scroll">
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <p className="opacity-40 text-sm">
              No messages yet. Say hi! 👋
            </p>
          </div>
        )}

        {messages.map((msg) => {
          const isMe = msg.user?.id === authUser._id
          return (
            <div
              key={msg.id}
              className={`flex items-end gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}
            >
              {/* Avatar */}
              <div className="shrink-0 size-7 rounded-full overflow-hidden">
                <img
                  src={msg.user?.image || `https://api.dicebear.com/7.x/adventurer/png?seed=${msg.user?.id}`}
                  alt={msg.user?.name}
                  className="object-cover w-full h-full"
                />
              </div>

              {/* Bubble */}
              <div
                className={`flex flex-col gap-1 max-w-[70%] ${isMe ? 'items-end' : 'items-start'}`}
              >
                {!isMe && (
                  <span className="text-[10px] opacity-50 ml-1">
                    {msg.user?.name}
                  </span>
                )}
                <div
                  className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm break-words ${
                    isMe
                      ? 'bg-primary text-primary-content rounded-br-none'
                      : 'bg-base-300 text-base-content rounded-bl-none'
                  }`}
                >
                  {msg.text}
                </div>
                <span className="text-[10px] opacity-40 px-1">
                  {formatTime(msg.created_at)}
                </span>
              </div>
            </div>
          )
        })}

        <div ref={messagesEndRef} />
      </div>

      {/* ─── Input ─── */}
      <form
        onSubmit={handleSend}
        className="flex items-center gap-2 px-4 py-3 border-t bg-base-200"
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          className="input input-bordered flex-1 text-sm h-10"
          autoFocus
        />
        <button
          type="submit"
          disabled={!inputText.trim() || sending}
          className="btn btn-primary btn-sm h-10 px-4"
        >
          {sending ? (
            <Loader2Icon className="size-4 animate-spin" />
          ) : (
            <SendIcon className="size-4" />
          )}
        </button>
      </form>
    </div>
  )
}

export default ChatPage
