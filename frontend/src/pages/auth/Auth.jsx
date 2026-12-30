import { useState, useEffect, useRef } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Form, Input, Button, Alert, Progress } from 'antd'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowRight, LockKeyhole, UserRound, ShieldCheck, Mail, AtSign, Undo2 } from 'lucide-react'
import { Brand } from '../../components/Kit'
import { useStore } from '../../context/Store'
import api from '../../services/api'
const images = [
  '1500530855697-b586d89ba3ee',
  '1470071459604-3b5ec3a7fe05',
  '1470770841072-f978cf4d019e',
].map((x) => '/media/' + x + '.jpg')
function Grid({ image, mirror, cells, set }) {
  const canvas = useRef()
  useEffect(() => {
    const c = canvas.current,
      ctx = c.getContext('2d'),
      img = new Image()
    img.onload = () => {
      const s = Math.min(img.width, img.height)
      ctx.save()
      if (mirror) {
        ctx.translate(800, 0)
        ctx.scale(-1, 1)
      }
      ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 800, 800)
      ctx.restore()
    }
    img.src = images[image]
    return () => {
      img.onload = null
    }
  }, [image, mirror])
  function choose(i) {
    if (cells.includes(i)) set(cells.filter((n) => n !== i))
    else if (cells.length < 5) set([...cells, i])
  }
  return (
    <div className="gridbox">
      <canvas
        ref={canvas}
        width={800}
        height={800}
        aria-label="Scene with a five by five grid"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          choose(
            Math.floor(((e.clientY - r.top) * 5) / r.height) * 5 +
              Math.floor(((e.clientX - r.left) * 5) / r.width),
          )
        }}
      />
      <div className="cellgrid">
        {Array.from({ length: 25 }, (_, i) => (
          <button
            type="button"
            key={i}
            aria-label={'Cell ' + (i + 1)}
            aria-pressed={cells.includes(i)}
            onClick={() => choose(i)}
          >
            {cells.includes(i) && (
              <motion.span initial={{ scale: 0.6 }} animate={{ scale: 1 }}>
                {cells.indexOf(i) + 1}
              </motion.span>
            )}
          </button>
        ))}
      </div>
    </div>
  )
}
export default function Auth({ mode }) {
  const register = mode === 'register',
    pixel = mode === 'pixel',
    loc = useLocation(),
    nav = useNavigate(),
    { setUser } = useStore()
  const c = loc.state?.challenge,
    admin = mode === 'admin' || loc.state?.admin,
    from = loc.state?.from
  const [image, select] = useState(c?.image ?? 0),
    [cells, set] = useState([]),
    [error, fail] = useState(''),
    [busy, wait] = useState(false)
  if (pixel && !c) return <Navigate replace to="/login" />
  const sign = admin ? '/admin/login' : '/login'
  async function submit(data) {
    fail('')
    wait(true)
    try {
      if (pixel) {
        const user = await api.post('/auth/graphical-verify', { challenge: c.challenge, image, cells })
        setUser(user)
        nav(admin ? '/admin' : from || '/dashboard', { replace: true })
      } else {
        const challenge = await api.post(
          register ? '/auth/register' : '/auth/login',
          register ? data : { ...data, admin: !!admin },
        )
        nav('/pixel', { state: { challenge, admin, from }, replace: true })
      }
    } catch (e) {
      fail(e.message)
      set([])
    } finally {
      wait(false)
    }
  }
  return (
    <main className="auth">
      <section className="authArt night">
        <Brand />
        <div className="orb">
          <div>
            <ShieldCheck strokeWidth={1.15} />
          </div>
        </div>
        <div>
          <div className="label">Aegis / Identity</div>
          <h2>
            One image.
            <br />
            Your private pattern.
          </h2>
          <p>Sign in with a password and an ordered sequence of points only you know.</p>
        </div>
      </section>
      <section className="authBody">
        <div className="authCard">
          <div className="mobile mb-6">
            <Brand />
          </div>
          <div className="label">
            {admin ? 'Administrator' : pixel ? 'Step 02 / 02' : 'Step 01 / 02'}
          </div>
          <h2>
            {pixel
              ? c.setup
                ? 'Create your pattern'
                : 'Verify your pattern'
              : register
                ? 'Create an account'
                : admin
                  ? 'Admin sign in'
                  : 'Welcome back'}
          </h2>
          <p className="mb-5">
            {pixel
              ? c.setup
                ? 'Choose a scene and select 3–5 different cells. Remember their order.'
                : c.mirror
                  ? 'Mirrored scene. Follow the same landmarks in your original order.'
                  : 'Select your landmarks in the original order.'
              : register
                ? 'Set up secure access to your purchases.'
                : 'Enter your credentials to continue.'}
          </p>
          <AnimatePresence>
            {error && (
              <motion.div
                className="mb-4"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                role="alert"
              >
                <Alert type="error" message={error} showIcon />
              </motion.div>
            )}
          </AnimatePresence>
          {pixel ? (
            <>
              {c.setup && (
                <div className="gallery">
                  {images.map((src, i) => (
                    <button
                      key={src}
                      aria-label={'Scene ' + (i + 1)}
                      aria-pressed={image === i}
                      onClick={() => {
                        select(i)
                        set([])
                      }}
                    >
                      <img src={src} alt="" />
                    </button>
                  ))}
                </div>
              )}
              <Grid {...{ image, cells, set, mirror: c.mirror }} />
              <div className="row mt-3">
                <b>{cells.length} of 5 selected</b>
                <button className="link" onClick={() => set(cells.slice(0, -1))}>
                  <Undo2 size={16} /> Undo
                </button>
              </div>
              <Progress percent={cells.length * 20} showInfo={false} strokeColor="#6366f1" />
              {error ? (
                <Link className="cta w-full" to={sign} state={{ from }}>
                  Sign in again
                </Link>
              ) : (
                <Button type="primary" block loading={busy} disabled={cells.length < 3} onClick={submit}>
                  {c.setup ? 'Save pattern' : 'Verify pattern'}
                  <ShieldCheck size={18} />
                </Button>
              )}
              <Link className="link mt-4" to={sign} state={{ from }}>
                Start over
              </Link>
            </>
          ) : (
            <>
              <Form layout="vertical" requiredMark={false} onFinish={submit}>
                {register && (
                  <>
                    <Form.Item label="Full name" name="name" rules={[{ required: true, max: 70 }]}>
                      <Input prefix={<UserRound />} autoComplete="name" />
                    </Form.Item>
                    <Form.Item label="Email" name="email" rules={[{ required: true, type: 'email' }]}>
                      <Input prefix={<Mail />} autoComplete="email" />
                    </Form.Item>
                  </>
                )}
                <Form.Item
                  label="Username"
                  name="username"
                  rules={[
                    {
                      required: true,
                      pattern: /^[a-zA-Z0-9_.-]{3,30}$/,
                      message: 'Use 3–30 letters, digits, dots, dashes or underscores.',
                    },
                  ]}
                >
                  <Input prefix={<AtSign />} autoComplete="username" />
                </Form.Item>
                <Form.Item
                  label="Password"
                  name="password"
                  rules={[{ required: true, min: register ? 12 : 1, max: 128 }]}
                >
                  <Input.Password
                    prefix={<LockKeyhole />}
                    autoComplete={register ? 'new-password' : 'current-password'}
                    placeholder={register ? 'At least 12 characters' : ''}
                  />
                </Form.Item>
                <Button block type="primary" htmlType="submit" loading={busy}>
                  Continue <ArrowRight size={17} />
                </Button>
              </Form>
              <p className="text-center mt-5">
                {register ? 'Already registered? ' : admin ? 'Shopping instead? ' : 'New to Aegis? '}
                <Link className="link" state={{ from }} to={register || admin ? '/login' : '/register'}>
                  {register || admin ? 'Sign in' : 'Create account'}
                </Link>
              </p>
            </>
          )}
        </div>
      </section>
    </main>
  )
}
