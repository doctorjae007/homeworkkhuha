import { Navigate, Route, Routes } from 'react-router-dom'
import Home from './pages/Home'
import RoomForm from './pages/RoomForm'
import Room from './pages/Room'
import NewAssignment from './pages/NewAssignment'
import Assignment from './pages/Assignment'
import Roster from './pages/Roster'
import Teachers from './pages/Teachers'
import EditAssignment from './pages/EditAssignment'
import { ClassroomStudents, StudentSearch, StudentWork } from './pages/Student'
import { Layout } from './components/ui'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<StudentSearch />} />
      <Route path="/teacher" element={<Home />} />
      <Route path="/new" element={<RoomForm />} />
      <Route path="/room/:roomId" element={<Room />} />
      <Route path="/room/:roomId/edit" element={<RoomForm />} />
      <Route path="/room/:roomId/new" element={<NewAssignment />} />
      <Route path="/a/:assignmentId" element={<Assignment />} />
      <Route path="/a/:assignmentId/edit" element={<EditAssignment />} />
      <Route path="/students" element={<Roster />} />
      <Route path="/teachers" element={<Teachers />} />
      <Route path="/find" element={<Navigate to="/" replace />} />
      <Route path="/c/:classroom" element={<ClassroomStudents />} />
      <Route path="/s/:studentId" element={<StudentWork />} />
      <Route path="*" element={<Layout back="/">ไม่พบหน้านี้</Layout>} />
    </Routes>
  )
}
