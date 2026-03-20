import { useEffect, useState } from "react"
import { getMotivationalMessage } from "../assets/assets"
import { useAppContext } from "../context/AppContext"
import type { ActivityEntry, DailyRecommendations, FoodEntry } from "../types"
import Card from "../components/ui/Card"
import ProgressBar from "../components/ui/ProgressBar"
import { Activity, CalendarRangeIcon, DumbbellIcon, FlameIcon, HamburgerIcon, Loader2Icon, Ruler, ScaleIcon, SparklesIcon, TrendingUpIcon, TrophyIcon, UtensilsCrossedIcon, ZapIcon } from "lucide-react"
import CaloriesChart from "../components/CaloriesChart"
import api from "../configs/api"
import Button from "../components/ui/Button"
import Input from "../components/ui/Input"
import toast from "react-hot-toast"


const Dashboard = () => {

  const {user, allActivityLogs, allFoodLogs, allWeightLogs, setAllWeightLogs} = useAppContext()
  const [todayFood, setTodayFood] = useState<FoodEntry[]>([])
  const [todayActivities, setTodayActivities] = useState<ActivityEntry[]>([])
  const [recommendations, setRecommendations] = useState<DailyRecommendations | null>(null)
  const [recommendationsLoading, setRecommendationsLoading] = useState(false)
  const [recommendationsError, setRecommendationsError] = useState("")
  const [weightInput, setWeightInput] = useState<number | ''>('')
  const [weightSaving, setWeightSaving] = useState(false)

  const DAILY_CALORIE_LIMIT: number = user?.dailyCalorieIntake || 2000;

  // Load user data
  const loadUserData = () => {
    const today = new Date().toISOString().split('T')[0];

    const foodData = allFoodLogs.filter((f: FoodEntry)=> f.createdAt?.split('T')[0] === today)
    setTodayFood(foodData)

    const activityData = allActivityLogs.filter((a: ActivityEntry)=> a.createdAt?.split('T')[0] === today)
    setTodayActivities(activityData)

  }

  useEffect(()=>{
    (()=>{loadUserData()})();
  },[allActivityLogs, allFoodLogs])

  useEffect(() => {
    if (!user?.token) return;

    const fetchRecommendations = async () => {
      setRecommendationsLoading(true)
      setRecommendationsError("")

      try {
        const { data } = await api.get('/api/recommendations/daily')
        setRecommendations(data.recommendations)
      } catch (error: any) {
        console.log(error)
        setRecommendationsError(error?.response?.data?.error?.message || error?.message || 'Failed to load recommendations')
      } finally {
        setRecommendationsLoading(false)
      }
    }

    void fetchRecommendations()
  }, [user?.token, allFoodLogs.length, allActivityLogs.length])

  const totalCalories: number = todayFood.reduce((sum, item)=> sum + item.calories, 0)

  const remainingCalories: number = DAILY_CALORIE_LIMIT - totalCalories;

  const totalActiveMinutes: number = todayActivities.reduce((sum, item)=> sum + item.duration, 0)

  const totalBurned: number = todayActivities.reduce((sum, item)=> sum + (item.calories || 0), 0)

  const motivation = getMotivationalMessage(totalCalories, totalActiveMinutes, DAILY_CALORIE_LIMIT)
  const sortedWeightLogs = [...allWeightLogs].sort((a, b) => new Date(a.createdAt || '').getTime() - new Date(b.createdAt || '').getTime())
  const baselineWeight = sortedWeightLogs[0]?.weight || Number(user?.weight || 0)
  const latestWeight = sortedWeightLogs[sortedWeightLogs.length - 1]?.weight || Number(user?.weight || 0)
  const targetWeight = user?.goal === 'lose'
    ? Math.max(baselineWeight - 5, 1)
    : user?.goal === 'gain'
      ? baselineWeight + 5
      : baselineWeight
  const weightDistance = Math.abs(targetWeight - baselineWeight)
  const progressDistance = Math.abs(latestWeight - baselineWeight)
  const weightProgressPercent = user?.goal === 'maintain'
    ? 100
    : weightDistance === 0
      ? 0
      : Math.min(Math.round((progressDistance / weightDistance) * 100), 100)
  const weightTrend = latestWeight - baselineWeight

  const dateKeys = Array.from(new Set([
    ...allFoodLogs.map((entry) => entry.createdAt?.split('T')[0]).filter(Boolean),
    ...allActivityLogs.map((entry) => entry.createdAt?.split('T')[0]).filter(Boolean),
    ...allWeightLogs.map((entry) => entry.createdAt?.split('T')[0]).filter(Boolean),
  ])) as string[]

  const sortedDateKeys = dateKeys.sort((a, b) => new Date(b).getTime() - new Date(a).getTime())
  let streakCount = 0
  let streakPointer = new Date()
  for (const dateKey of sortedDateKeys) {
    const expectedDate = streakPointer.toISOString().split('T')[0]
    if (dateKey === expectedDate) {
      streakCount += 1
      streakPointer.setDate(streakPointer.getDate() - 1)
      continue
    }

    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    if (streakCount === 0 && dateKey === yesterday.toISOString().split('T')[0]) {
      streakCount += 1
      streakPointer = new Date(yesterday)
      streakPointer.setDate(streakPointer.getDate() - 1)
      continue
    }

    break
  }

  const now = new Date()
  const currentDay = now.getDay()
  const daysSinceSaturday = currentDay >= 6 ? currentDay - 6 : currentDay + 1
  const saturday = new Date(now)
  saturday.setDate(now.getDate() - daysSinceSaturday)
  saturday.setHours(0, 0, 0, 0)
  const sunday = new Date(saturday)
  sunday.setDate(saturday.getDate() + 1)
  const monday = new Date(saturday)
  monday.setDate(saturday.getDate() + 2)
  const saturdayKey = saturday.toISOString().split('T')[0]
  const sundayKey = sunday.toISOString().split('T')[0]
  const mondayTime = monday.getTime()
  const weekendFood = allFoodLogs.filter((entry) => {
    const time = new Date(entry.createdAt || '').getTime()
    return time >= saturday.getTime() && time < mondayTime
  })
  const weekendActivities = allActivityLogs.filter((entry) => {
    const time = new Date(entry.createdAt || '').getTime()
    return time >= saturday.getTime() && time < mondayTime
  })
  const weekendWeights = allWeightLogs
    .filter((entry) => {
      const time = new Date(entry.createdAt || '').getTime()
      return time >= saturday.getTime() && time < mondayTime
    })
    .sort((a, b) => new Date(a.createdAt || '').getTime() - new Date(b.createdAt || '').getTime())
  const weekendIntake = weekendFood.reduce((sum, item) => sum + item.calories, 0)
  const weekendBurn = weekendActivities.reduce((sum, item) => sum + (item.calories || 0), 0)
  const weekendMinutes = weekendActivities.reduce((sum, item) => sum + item.duration, 0)
  const weekendWeightChange = weekendWeights.length >= 2 ? Number(weekendWeights[weekendWeights.length - 1].weight) - Number(weekendWeights[0].weight) : 0

  const handleWeightCheckIn = async () => {
    if (!weightInput || Number(weightInput) <= 0) {
      return toast.error('Enter a valid weight')
    }

    try {
      setWeightSaving(true)
      const { data } = await api.post('/api/weight-logs', { data: { weight: Number(weightInput) } })
      setAllWeightLogs((prev) => [data, ...prev])
      setWeightInput('')
      toast.success('Weight logged')
    } catch (error: any) {
      console.log(error)
      toast.error(error?.response?.data?.error?.message || error?.message || 'Failed to log weight')
    } finally {
      setWeightSaving(false)
    }
  }

  return (
    <div className="page-container">
      {/* Header */}
      <div className="dashboard-header">
        <p className='text-emerald-100 text-sm font-medium'>Welcome back</p>
        <h1 className="text-2xl font-bold mt-1">{`Hi there! 👋 ${user?.username}`}</h1>

        {/* Motivation Card */}
        <div className="mt-6 bg-white/20 backdrop-blur-sm rounded-2xl p-4">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{motivation.emoji}</span>
            <p className="text-white font-medium">{motivation.text}</p>
          </div>
        </div>

      </div>

      {/* Main Content */}
      <div className="dashboard-grid">
        {/* Calories Card */}
        <Card className="shadow-lg col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-orange-100 flex items-center justify-center">
                <HamburgerIcon className='w-6 h-6 text-orange-500'/>
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Calories Consumed</p>
                <p className="text-2xl font-bold text-slate-800 dark:text-white">{totalCalories}</p>
              </div>

            </div>
            <div className="text-right">
              <p className="text-sm text-slate-500 dark:text-slate-400">Limit</p>
              <p className="text-2xl font-bold text-slate-800 dark:text-white">{DAILY_CALORIE_LIMIT}</p>
            </div>
          </div>
          <ProgressBar value={totalCalories} max={DAILY_CALORIE_LIMIT}/>

          <div className="mt-4 flex justify-between items-center">
            <div className={`px-3 py-1.5 rounded-lg ${remainingCalories >= 0 ? 'bg-emerald-50 dark:bg-emerald-900/10 text-emerald-700 dark:text-emerald-400' : 'bg-red-50 dark:bg-red-900/10 text-red-700 dark:text-red-400'}`}>
              <span className="text-sm font-medium">
                {remainingCalories >= 0 ? `${remainingCalories} kcal remaining` : `${Math.abs(remainingCalories)} kcal over`}
              </span>
            </div>

            <span className="text-sm text-slate-400">{Math.round((totalCalories / DAILY_CALORIE_LIMIT) * 100)}%</span>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 my-4"></div>

          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-orange-100 flex items-center justify-center">
                <FlameIcon className='w-6 h-6 text-orange-500'/>
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Calories Burned</p>
                <p className="text-2xl font-bold text-slate-800 dark:text-white">{totalBurned}</p>
              </div>

            </div>
            <div className="text-right">
              <p className="text-sm text-slate-500 dark:text-slate-400">Goal</p>
              <p className="text-2xl font-bold text-slate-800 dark:text-white">{user?.dailyCalorieBurn || 400}</p>
            </div>
          </div>
          <ProgressBar value={totalBurned} max={user?.dailyCalorieBurn || 400}/>
        </Card>

        {/* Stats Row */}
        <div className="dashboard-card-grid">
          {/* Active Minutes */}
          <Card>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
                <Activity className='w-5 h-5 text-blue-500'/>
              </div>
              <p className="text-sm text-slate-500">Active</p>
            </div>
            <p className="text-2xl font-bold text-slate-800 dark:text-white">{totalActiveMinutes}</p>
            <p className="text-sm text-slate-400">minutes today</p>
          </Card>

          {/* Activities Count */}
          <Card>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
                <ZapIcon className='w-5 h-5 text-purple-500'/>
              </div>
              <p className="text-sm text-slate-500">Workouts</p>
            </div>
            <p className="text-2xl font-bold text-slate-800 dark:text-white">{todayActivities.length}</p>
            <p className="text-sm text-slate-400">activities logged</p>
          </Card>

          <Card>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
                <TrophyIcon className='w-5 h-5 text-amber-500'/>
              </div>
              <p className="text-sm text-slate-500">Streak</p>
            </div>
            <p className="text-2xl font-bold text-slate-800 dark:text-white">{streakCount}</p>
            <p className="text-sm text-slate-400">consecutive active days</p>
          </Card>
        </div>

         {/* Goal Card */}
         {user && ( // This card will span both columns on large screens
          <Card className="bg-linear-to-r from-slate-800 to-slate-700">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center">
                <TrendingUpIcon className='w-6 h-6 text-emerald-400'/>
              </div>
              <div>
                <p className="text-slate-400 text-sm">Your Goal</p>
                <p className="text-white font-semibold capitalize">
                  {user.goal === 'lose' && '🔥 Lose Weight'}
                  {user.goal === 'maintain' && '⚖️ Maintain Weight'}
                  {user.goal === 'gain' && '💪 Gain Muscle'}
                </p>
              </div>
            </div>
          </Card>
         )}

          {/* Body Metrics Card */}
          {user && user.weight && (
            <Card>
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 rounded-xl bg-indigo-100 flex items-center justify-center">
                  <ScaleIcon className='w-6 h-6 text-indigo-500'/>
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800 dark:text-white">Body Metrics</h3>
                  <p className="text-slate-500 text-sm">Your stats</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                      <ScaleIcon className='w-4 h-4 text-slate-500' />
                    </div>
                    <span className="text-sm text-slate-500 dark:text-slate-400">Weight</span>
                  </div>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{user.weight} kg</span>
                </div>

                {user.height && (
                  <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                      <Ruler className='w-4 h-4 text-slate-500' />
                    </div>
                    <span className="text-sm text-slate-500 dark:text-slate-400">Height</span>
                  </div>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{user.height} cm</span>
                </div>
                )}

                {user.height && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium text-slate-700 dark:text-slate-300">BMI</span>
                      {(()=>{
                        const bmi = (user.weight / Math.pow(user.height / 100, 2)).toFixed(1);
                        const getStatus = (b: number)=>{
                          if(b < 18.5) return {
                            color: 'text-blue-500',
                            bg: 'bg-blue-500' };
                          if(b < 25) return {
                            color: 'text-emerald-500', 
                            bg: 'bg-emerald-500'
                          };
                          if(b < 30) return {
                            color: 'text-orange-500', 
                            bg: 'bg-orange-500'
                          };

                          return {
                            color: 'text-red-500', 
                            bg: 'bg-red-500'
                          };
                        }
                        const status = getStatus(Number(bmi));
                        return <span className={`text-lg font-bold ${status.color}`}>{bmi}</span>
                      })()}
                    </div>

                     {/* BMI Scale Visual */}
                     <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
                      <div className="flex-1 bg-blue-400 opacity-30"></div>
                      <div className="flex-1 bg-emerald-400 opacity-30"></div>
                      <div className="flex-1 bg-orange-400 opacity-30"></div>
                      <div className="flex-1 bg-red-400 opacity-30"></div>
                     </div>
                     <div className="flex justify-between mt-1 text-[10px] text-slate-400">
                      <span>18.5</span>
                      <span>25</span>
                      <span>30</span>
                     </div>
                  </div>
                )}
              </div>
            </Card>
          )}

          <Card>
            <div className="flex items-center gap-4 mb-5">
              <div className="w-12 h-12 rounded-xl bg-cyan-100 flex items-center justify-center">
                <ScaleIcon className='w-6 h-6 text-cyan-600'/>
              </div>
              <div>
                <h3 className="font-semibold text-slate-800 dark:text-white">Weight Tracker</h3>
                <p className="text-slate-500 text-sm">Log weight and track progress toward your goal</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Start</p>
                  <p className="text-lg font-semibold text-slate-800 dark:text-white">{baselineWeight.toFixed(1)} kg</p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Current</p>
                  <p className="text-lg font-semibold text-slate-800 dark:text-white">{latestWeight.toFixed(1)} kg</p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Target</p>
                  <p className="text-lg font-semibold text-slate-800 dark:text-white">{targetWeight.toFixed(1)} kg</p>
                </div>
              </div>

              <ProgressBar value={weightProgressPercent} max={100}/>

              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500 dark:text-slate-400">
                  {user?.goal === 'maintain'
                    ? 'Maintaining your current weight'
                    : `${weightProgressPercent}% of your 5 kg ${user?.goal === 'lose' ? 'cut' : 'gain'} target`}
                </span>
                <span className={`${weightTrend === 0 ? 'text-slate-500 dark:text-slate-400' : weightTrend < 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-orange-600 dark:text-orange-400'} font-medium`}>
                  {weightTrend === 0 ? 'No change yet' : `${weightTrend > 0 ? '+' : ''}${weightTrend.toFixed(1)} kg`}
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                <Input
                  label="Today's weight"
                  type="number"
                  value={weightInput}
                  onChange={(value)=>setWeightInput(value === '' ? '' : Number(value))}
                  placeholder="Enter your weight in kg"
                  min={1}
                />
                <Button onClick={handleWeightCheckIn} className="sm:self-end" disabled={weightSaving}>
                  {weightSaving ? 'Saving...' : 'Log Weight'}
                </Button>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                Latest check-in: {sortedWeightLogs[sortedWeightLogs.length - 1]?.createdAt ? new Date(sortedWeightLogs[sortedWeightLogs.length - 1].createdAt || '').toLocaleString() : 'Using profile weight as baseline'}
              </p>
            </div>
          </Card>

           {/* Quick Summary */}
           <Card>
            <h3 className="font-semibold text-slate-800 dark:text-white mb-4">Today's Summary</h3>

            <div className="space-y-3">
              <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Meals logged</span>
                <span className="font-medium text-slate-700 dark:text-slate-200">{todayFood.length}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Total calories</span>
                <span className="font-medium text-slate-700 dark:text-slate-200">{totalCalories} kcal</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-slate-500 dark:text-slate-400">Active time</span>
                <span className="font-medium text-slate-700 dark:text-slate-200">{totalActiveMinutes} min</span>
              </div>

            </div>
           </Card>

           <Card>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center">
                <CalendarRangeIcon className="w-5 h-5 text-violet-600" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-800 dark:text-white">Weekend Summary</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">{saturdayKey} to {sundayKey}</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Meals logged</span>
                <span className="font-medium text-slate-700 dark:text-slate-200">{weekendFood.length}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Calories consumed</span>
                <span className="font-medium text-slate-700 dark:text-slate-200">{weekendIntake} kcal</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Workout minutes</span>
                <span className="font-medium text-slate-700 dark:text-slate-200">{weekendMinutes} min</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Calories burned</span>
                <span className="font-medium text-slate-700 dark:text-slate-200">{weekendBurn} kcal</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-slate-500 dark:text-slate-400">Weight change</span>
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {weekendWeights.length >= 2 ? `${weekendWeightChange > 0 ? '+' : ''}${weekendWeightChange.toFixed(1)} kg` : 'Need 2 check-ins'}
                </span>
              </div>
            </div>
           </Card>

           <Card className="col-span-2">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h3 className="font-semibold text-slate-800 dark:text-white">AI Recommendations</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Food and exercise suggestions based on your profile and recent logs</p>
              </div>
              {recommendations?.source && (
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${recommendations.source === 'ai' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300' : 'bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300'}`}>
                  {recommendations.source === 'ai' ? 'AI powered' : 'Smart fallback'}
                </span>
              )}
            </div>

            {recommendationsLoading ? (
              <div className="flex items-center justify-center py-12 text-slate-500 dark:text-slate-400">
                <Loader2Icon className="size-6 animate-spin mr-3 text-emerald-500" />
                Generating recommendations...
              </div>
            ) : recommendationsError ? (
              <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-5 text-sm text-red-600 dark:border-red-900/30 dark:bg-red-900/10 dark:text-red-300">
                {recommendationsError}
              </div>
            ) : recommendations ? (
              <div className="space-y-6">
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/20 flex items-center justify-center">
                      <SparklesIcon className="size-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">{recommendations.summary}</p>
                  </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <UtensilsCrossedIcon className="size-5 text-orange-500" />
                      <h4 className="font-semibold text-slate-800 dark:text-white">Food Suggestions</h4>
                    </div>
                    <div className="space-y-3">
                      {recommendations.foodSuggestions.map((item) => (
                        <div key={`${item.name}-${item.timing}`} className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4">
                          <div className="flex items-center justify-between gap-3">
                            <p className="font-medium text-slate-800 dark:text-white">{item.name}</p>
                            <span className="text-xs rounded-full bg-orange-50 px-2.5 py-1 text-orange-700 dark:bg-orange-900/20 dark:text-orange-300">{item.timing}</span>
                          </div>
                          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">{item.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <DumbbellIcon className="size-5 text-blue-500" />
                      <h4 className="font-semibold text-slate-800 dark:text-white">Exercise Suggestions</h4>
                    </div>
                    <div className="space-y-3">
                      {recommendations.exerciseSuggestions.map((item) => (
                        <div key={`${item.name}-${item.duration}`} className="rounded-2xl border border-slate-100 dark:border-slate-800 p-4">
                          <div className="flex items-center justify-between gap-3">
                            <p className="font-medium text-slate-800 dark:text-white">{item.name}</p>
                            <span className="text-xs rounded-full bg-blue-50 px-2.5 py-1 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300">
                              {item.duration} min {item.intensity ? `· ${item.intensity}` : ''}
                            </span>
                          </div>
                          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">{item.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
           </Card>

           {/* Activity & Intake Graph */}
           <Card className="col-span-2">
            <h3 className="font-semibold text-slate-800 dark:text-white mb-2">This Week's Progress</h3>
            <CaloriesChart />
           </Card>
      </div>
    </div>
  )
}

export default Dashboard
